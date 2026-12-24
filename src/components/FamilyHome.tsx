import { useCallback, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { Period } from '../../supabase/functions/carepulse/core.ts'
import { useCircle } from '../lib/circle'
import { loadDashboard, looseEnds, type Loose } from '../lib/dashboard'
import { formatDayInline, formatTime, startOfPeriod } from '../lib/dates'
import type { Membership } from '../lib/types'
import { useRecords } from '../lib/useRecords'
import { CarePulseCard } from './CarePulseCard'
import { Icon } from './Icon'
import type { ICONS } from './icons'
import { PhotoHero } from './PhotoHero'
import { ErrorNote } from './ui'

const SHOWN = 4

/** A glass tile with a live headline that opens the full page. */
function Tile<T extends { id: string }>({ to, icon, title, items = [], children }: {
  to: string
  icon: keyof typeof ICONS
  title: string
  items?: T[]
  children: (item: T) => ReactNode
}) {
  return (
    <li>
      <Link to={to} className="flex h-full gap-4 rounded-2xl border border-line bg-panel p-4 hover:bg-panel-strong">
        <span className="bg-action grid size-12 shrink-0 place-items-center rounded-2xl shadow-lg shadow-black/30 ring-1 ring-white/30 ring-inset">
          <Icon name={icon} />
        </span>
        <div className="min-w-0 flex-1 wrap-break-word">
          <h2 className="text-lg font-bold">{title}</h2>
          <ul className="mt-1 space-y-2">
            {items.slice(0, SHOWN).map((item) => <li key={item.id}>{children(item)}</li>)}
          </ul>
          {items.length > SHOWN && <p className="mt-2 font-semibold text-accent">and {items.length - SHOWN} more</p>}
        </div>
      </Link>
    </li>
  )
}

const Detail = ({ children }: { children: ReactNode }) => <span className="block text-sm text-muted">{children}</span>

export function FamilyHome({ current, firstName }: { current: Membership; firstName: string }) {
  const { members, nameOf } = useCircle()
  const [period, setPeriod] = useState<Period>('daily')
  const circleId = current.circle.id
  const load = useCallback(() => loadDashboard(circleId), [circleId])
  const { data, failed } = useRecords(load)

  const reason = (item: Loose) => {
    if (item.why === 'overdue') {
      return `Overdue since ${formatDayInline(item.since)}, ${item.who ? nameOf(item.who) : 'nobody assigned'}`
    }
    if (item.why === 'nobody going') return `${formatDayInline(item.when)} at ${formatTime(item.when)}, nobody going along yet`
    return 'Nobody assigned yet'
  }

  const when = period === 'daily' ? 'today' : 'this week'
  const since = data && startOfPeriod(period, data.loadedAt)
  const done = data?.done.filter((task) => task.completed_at! >= since!) ?? []
  const updates = data?.updates.filter((update) => update.created_at >= since!) ?? []
  const loose = data ? looseEnds(data.pending, data.visits, data.loadedAt) : []

  return (
    <>
      <PhotoHero>
        <p className="text-lg">Hello{firstName && `, ${firstName}`}</p>
        <h1 className="text-4xl font-bold sm:text-5xl">{current.circle.elder_name}’s circle</h1>
        <p className="mt-1 text-lg">{members.map((m) => m.full_name.split(' ')[0]).join(', ')}</p>
      </PhotoHero>

      {failed && <ErrorNote>We couldn’t load the latest news. Check your connection and refresh the page.</ErrorNote>}

      <div className={loose.length > 0 ? 'grid items-start gap-6 lg:grid-cols-[2fr_3fr]' : ''}>
      {loose.length > 0 && (
        <section aria-labelledby="loose-ends" className="rounded-2xl border border-marigold/50 bg-panel p-5">
          <h2 id="loose-ends" className="text-xl font-bold text-marigold">Needs sorting out</h2>
          <ul className="mt-1 divide-y divide-line">
            {loose.slice(0, SHOWN).map((item) => (
              <li key={item.id}>
                <Link to={item.to} className="block py-3 wrap-break-word hover:text-accent">
                  <span className="font-semibold">{item.title}</span>
                  <Detail>{reason(item)}</Detail>
                </Link>
              </li>
            ))}
          </ul>
          {loose.length > SHOWN && <p className="text-muted">and {loose.length - SHOWN} more</p>}
        </section>
      )}

      <CarePulseCard circleId={circleId} period={period} onPeriod={setPeriod} />
      </div>

      {!data ? (
        !failed && <p role="status" className="text-muted">Loading the latest…</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          <Tile to="/tasks" icon="tasks" title={`${done.length} done ${when}`} items={done}>
            {(task) => <>{task.title}<Detail>{nameOf(task.completed_by)}</Detail></>}
          </Tile>
          <Tile to="/tasks" icon="todo" title={data.pending.length ? `${data.pending.length} still to do` : 'Nothing left to do'} items={data.pending}>
            {(task) => (
              <>
                {task.title}
                <Detail>
                  {task.assignee_id ? nameOf(task.assignee_id) : 'Nobody assigned yet'}
                  {task.due_at && `, ${new Date(task.due_at) < data.loadedAt ? 'overdue since' : 'due'} ${formatDayInline(task.due_at)}`}
                </Detail>
              </>
            )}
          </Tile>
          <Tile
            to="/appointments"
            icon="visits"
            title={data.visits.length ? `${data.visits.length} ${data.visits.length === 1 ? 'visit' : 'visits'} in the next 7 days` : 'No visits in the next 7 days'}
            items={data.visits}
          >
            {(visit) => (
              <>
                {visit.title}
                <Detail>
                  {formatDayInline(visit.starts_at)} at {formatTime(visit.starts_at)},{' '}
                  {visit.companion_id ? `with ${nameOf(visit.companion_id)}` : 'nobody going along yet'}
                </Detail>
              </>
            )}
          </Tile>
          <Tile
            to="/journal"
            icon="journal"
            title={updates.length ? `${updates.length} ${updates.length === 1 ? 'update' : 'updates'} ${when}` : `No updates ${when}`}
            items={updates.slice(0, 1)}
          >
            {(update) => <Detail>Latest from {nameOf(update.author_id)}, {formatDayInline(update.created_at)} at {formatTime(update.created_at)}</Detail>}
          </Tile>
        </ul>
      )}
    </>
  )
}
