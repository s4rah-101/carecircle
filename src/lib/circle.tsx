import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useAuth } from './auth'
import { useT } from './language'
import { supabase } from './supabase'
import { useOnReturn } from './useRecords'
import type { CareCircle, Member, Membership, Role } from './types'

type CircleState = {
  status: 'loading' | 'error' | 'ready'
  memberships: Membership[]
  /** The circle being viewed, or null if the person isn't in one yet. */
  current: Membership | null
  members: Member[]
  /** Refetch; pass an id to switch to that circle as well. */
  reload: (circleId?: string) => Promise<void>
  nameOf: (userId: string | null) => string
  /** Each member's own colour, by the order they joined. */
  colourOf: (userId: string | null) => string
}

const COLOURS = ['#ffc56e', '#ff9fb5', '#8ee3b5', '#8fcbff', '#c9b2ff', '#f2ea86']
const GONE = '#9aa0b8'

const CircleContext = createContext<CircleState | null>(null)

async function fetchCircles(userId: string, wantedId: string | null) {
  const mine = await supabase
    .from('circle_members')
    .select('role, circle:care_circles(id, elder_name, birth_year, city, notes)')
    .eq('user_id', userId)
    .order('joined_at')
    .overrideTypes<{ role: Role; circle: CareCircle }[], { merge: false }>()
  if (mine.error) throw mine.error

  const current = mine.data.find((m) => m.circle.id === wantedId) ?? mine.data[0] ?? null
  if (!current) return { memberships: mine.data, current, members: [] }

  const people = await supabase
    .from('circle_members')
    .select('user_id, role, profile:profiles!circle_members_user_id_fkey(full_name)')
    .eq('circle_id', current.circle.id)
    .order('joined_at')
    .overrideTypes<{ user_id: string; role: Role; profile: { full_name: string } }[], { merge: false }>()
  if (people.error) throw people.error

  return {
    memberships: mine.data,
    current,
    members: people.data.map(({ profile, ...m }) => ({ ...m, full_name: profile.full_name })),
  }
}

export function CircleProvider({ children }: { children: ReactNode }) {
  const t = useT()
  const userId = useAuth().user!.id
  const storageKey = `carecircle:current:${userId}`
  const [state, setState] = useState<Omit<CircleState, 'reload' | 'nameOf' | 'colourOf'>>({
    status: 'loading',
    memberships: [],
    current: null,
    members: [],
  })

  const reload = useCallback(
    async (circleId?: string) => {
      if (circleId) localStorage.setItem(storageKey, circleId)
      try {
        const next = await fetchCircles(userId, localStorage.getItem(storageKey))
        setState({ status: 'ready', ...next })
      } catch {
        // Keep showing what we have if a background refresh fails.
        setState((old) => (old.status === 'ready' ? old : { ...old, status: 'error' }))
      }
    },
    [userId, storageKey],
  )

  useEffect(() => {
    void reload()
  }, [reload])
  useOnReturn(reload)

  // People who have left are no longer visible to us, so their name is unknown.
  const nameOf = (id: string | null) =>
    state.members.find((m) => m.user_id === id)?.full_name ?? t('formerMember')

  const colourOf = (id: string | null) => {
    const place = state.members.findIndex((m) => m.user_id === id)
    return place < 0 ? GONE : COLOURS[place % COLOURS.length]
  }

  return <CircleContext value={{ ...state, reload, nameOf, colourOf }}>{children}</CircleContext>
}

export function useCircle() {
  const value = useContext(CircleContext)
  if (!value) throw new Error('useCircle must be used inside CircleProvider')
  return value
}
