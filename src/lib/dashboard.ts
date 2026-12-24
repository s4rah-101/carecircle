import { startOfPeriod, WEEK } from './dates'
import { supabase } from './supabase'
import type { Appointment, CareTask, JournalEntry } from './types'

export type DoneTask = Pick<CareTask, 'id' | 'title' | 'completed_at' | 'completed_by'>
export type PendingTask = Pick<CareTask, 'id' | 'title' | 'assignee_id' | 'due_at'>
export type NextVisit = Pick<Appointment, 'id' | 'title' | 'starts_at' | 'companion_id'>
export type Update = Pick<JournalEntry, 'id' | 'author_id' | 'created_at'>

/** Everything the family dashboard shows apart from the written summary. */
export async function loadDashboard(circleId: string) {
  const now = new Date()
  const weekStart = startOfPeriod('weekly', now)
  const [done, pending, visits, updates] = await Promise.all([
    supabase.from('care_tasks').select('id, title, completed_at, completed_by')
      .eq('circle_id', circleId).eq('status', 'done').gte('completed_at', weekStart)
      .order('completed_at', { ascending: false }).overrideTypes<DoneTask[], { merge: false }>(),
    supabase.from('care_tasks').select('id, title, assignee_id, due_at')
      .eq('circle_id', circleId).eq('status', 'pending')
      .order('due_at', { ascending: true, nullsFirst: false }).overrideTypes<PendingTask[], { merge: false }>(),
    loadVisits(circleId, now),
    supabase.from('journal_entries').select('id, author_id, created_at')
      .eq('circle_id', circleId).gte('created_at', weekStart)
      .order('created_at', { ascending: false }).overrideTypes<Update[], { merge: false }>(),
  ])
  for (const { error } of [done, pending, updates]) if (error) throw error
  return { done: done.data!, pending: pending.data!, updates: updates.data!, visits, loadedAt: now }
}

/** Visits in the next seven days, soonest first. */
export async function loadVisits(circleId: string, now = new Date()) {
  const { data, error } = await supabase.from('appointments').select('id, title, starts_at, companion_id')
    .eq('circle_id', circleId).gte('starts_at', now.toISOString())
    .lt('starts_at', new Date(now.getTime() + WEEK).toISOString())
    .order('starts_at').overrideTypes<NextVisit[], { merge: false }>()
  if (error) throw error
  return data
}

export type Loose = { id: string; title: string; to: string } & (
  | { why: 'overdue'; since: string; who: string | null }
  | { why: 'nobody assigned' }
  | { why: 'nobody going'; when: string }
)

/** Practical loose ends for the family to settle. Never a judgement about health. */
export function looseEnds(pending: PendingTask[], visits: NextVisit[], now: Date): Loose[] {
  const items: Loose[] = []
  for (const { id, title, due_at, assignee_id } of pending) {
    if (due_at && new Date(due_at) < now) {
      items.push({ id, title, to: '/tasks', why: 'overdue', since: due_at, who: assignee_id })
    } else if (!assignee_id) {
      items.push({ id, title, to: '/tasks', why: 'nobody assigned' })
    }
  }
  for (const { id, title, starts_at, companion_id } of visits) {
    if (!companion_id) items.push({ id, title, to: '/appointments', why: 'nobody going', when: starts_at })
  }
  return items
}
