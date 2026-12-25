import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { Link } from 'react-router'
import type { Period } from '../../supabase/functions/carepulse/core.ts'
import { useAuth } from '../lib/auth'
import { useCircle } from '../lib/circle'
import { loadDashboard } from '../lib/dashboard'
import { formatDay, formatDayInline, formatTime, greeting } from '../lib/dates'
import { pieceAt, piecesFor, type Piece } from '../lib/ring'
import type { Membership } from '../lib/types'
import { useRecords } from '../lib/useRecords'
import { useTaskToggle } from '../lib/useTaskToggle'
import { CarePulseCard } from './CarePulseCard'
import { Icon } from './Icon'
import { JournalForm } from './JournalForm'
import { Ring } from './Ring'
import { Sheet } from './Sheet'
import { ErrorNote } from './ui'

const HOLD = 800
/** A tiny tap under the finger, on phones that can. Browsers refuse it before the first touch. */
const buzz = (ms: number) => navigator.userActivation?.hasBeenActive && navigator.vibrate?.(ms)
const ACTION = 'inline-flex min-h-12 items-center gap-2 rounded-full px-2 whitespace-nowrap sm:px-4 font-semibold text-muted transition-colors hover:text-ink'

/** Home is one circle. Slide around it to see what today needs, and hold to do your part. */
export function Home({ current, firstName }: { current: Membership; firstName: string }) {
  const userId = useAuth().user!.id
  const { members, nameOf, colourOf } = useCircle()
  const { circle } = current
  const { data, failed, reload } = useRecords(useCallback(() => loadDashboard(circle.id), [circle.id]))
  const { toggle, saving, error } = useTaskToggle(reload)
  const [picked, setPicked] = useState<string | null>(null)
  const [holding, setHolding] = useState(false)
  const [sheet, setSheet] = useState<'pulse' | 'note' | null>(null)
  const [period, setPeriod] = useState<Period>('daily')
  const timer = useRef(0)
  const holdButton = useRef<HTMLButtonElement>(null)

  // A caregiver sees their own part; the family sees everyone's.
  const { pieces, left, whole } = data ? piecesFor(data, current.role === 'caregiver' ? userId : undefined) : { pieces: [], left: 0, whole: false }
  const piece = pieces.find((p) => p.id === picked)
  const next = data?.visits[0]
  const first = (id: string | null) => nameOf(id).split(' ')[0]

  useEffect(() => () => clearTimeout(timer.current), [])

  function pick(id: string | null) {
    if (id === picked) return
    stop()
    setPicked(id)
    if (id) buzz(8)
  }

  function follow(event: PointerEvent<SVGCircleElement>) {
    if (holding || saving || !pieces.length) return
    const box = event.currentTarget.ownerSVGElement!.getBoundingClientRect()
    pick(pieces[pieceAt(event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2, pieces.length)].id)
  }

  async function finish(task: Piece) {
    buzz(30)
    await toggle({ id: task.id, status: task.closed ? 'done' : 'pending' })
    setHolding(false)
    setPicked(null)
  }

  function start(task: Piece) {
    if (saving) return
    setHolding(true)
    timer.current = window.setTimeout(() => void finish(task), HOLD)
  }

  function stop() {
    if (saving) return
    clearTimeout(timer.current)
    setHolding(false)
  }

  const about = (p: Piece) => {
    if (p.kind === 'visit') return `${formatDay(p.when!)} at ${formatTime(p.when!)}. Nobody is going along yet.`
    if (p.closed) return `${first(p.by)}, ${formatDayInline(p.when!)} at ${formatTime(p.when!)}`
    const due = p.when && `${Date.parse(p.when) < data!.loadedAt.getTime() ? 'overdue since' : 'due'} ${formatDayInline(p.when)}`
    return [p.by ? first(p.by) : 'Nobody has this yet', due].filter(Boolean).join(', ')
  }

  return (
    <section
      aria-label={`${circle.elder_name}’s circle today`}
      className="flex min-h-[calc(100svh-13.1rem)] flex-col items-center justify-between gap-4 text-center sm:min-h-[calc(100svh-10.3rem)]"
      onKeyDown={(event) => event.key === 'Escape' && !sheet && pick(null)}
      onClick={(event) => event.target === event.currentTarget && pick(null)}
    >
      <p className="text-lg text-muted">{greeting()}{firstName && `, ${firstName}`}</p>
      {failed && <ErrorNote>We couldn’t load today. Check your connection and refresh the page.</ErrorNote>}
      {error && <ErrorNote>{error}</ErrorNote>}

      <div className="relative w-[min(88vw,55svh,31rem)] shrink-0">
        <Ring
          whole={whole}
          className={whole ? 'whole' : ''}
          arcs={pieces.map((p) => ({
            key: p.id,
            colour: p.closed ? colourOf(p.by) : null,
            loose: p.loose,
            active: p.id === picked,
            filling: p.id === picked && holding ? colourOf(userId) : undefined,
          }))}
        />
        {/* A wide, invisible band to slide along, so nobody has to aim. */}
        <svg viewBox="0 0 400 400" className="absolute inset-0 overflow-visible" aria-hidden="true">
          <circle
            cx="200" cy="200" r="176" fill="none" stroke="transparent" strokeWidth="72" className="cursor-pointer touch-none" pointerEvents="stroke"
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId)
              follow(event)
            }}
            onPointerMove={(event) => (event.pointerType === 'mouse' || event.buttons > 0) && follow(event)}
          />
        </svg>
        {/* The same pieces for keyboards and screen readers. */}
        <ul className="sr-only">
          {pieces.map((p) => (
            <li key={p.id}>
              <button onFocus={() => pick(p.id)} onClick={() => holdButton.current?.focus()}>{p.title}. {about(p)}</button>
            </li>
          ))}
        </ul>

        <div className="pointer-events-none absolute inset-[17%] flex flex-col items-center justify-center *:pointer-events-auto">
          {piece ? (
            <div key={piece.id} className="animate-fade flex w-full flex-col items-center wrap-break-word">
              <h2 className="line-clamp-3 text-xl leading-tight font-semibold sm:text-3xl">{piece.kind === 'note' ? `${first(piece.by)} wrote a note` : piece.title}</h2>
              <p className={`mt-1.5 text-sm sm:text-base ${piece.loose ? 'text-accent' : 'text-muted'}`}>{piece.kind === 'note' ? `${formatDay(piece.when!)} at ${formatTime(piece.when!)}` : about(piece)}</p>
              {piece.notes && <p className="mt-1 line-clamp-2 text-sm text-muted">{piece.notes}</p>}
              {piece.kind === 'note' && <Link to="/journal" className="mt-3 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Read it</Link>}
              {piece.kind === 'visit' && <Link to="/appointments" className="mt-3 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Choose someone</Link>}
              {piece.kind === 'task' && piece.closed && (
                <button disabled={saving !== ''} onClick={() => void finish(piece)} className="mt-3 min-h-11 px-3 font-semibold text-muted underline underline-offset-4 hover:text-ink">Undo</button>
              )}
              {piece.kind === 'task' && !piece.closed && (
                <button
                  ref={holdButton}
                  disabled={saving !== ''}
                  onPointerDown={(event) => event.button === 0 && start(piece)}
                  onPointerUp={stop}
                  onPointerLeave={stop}
                  onPointerCancel={stop}
                  onContextMenu={(event) => event.preventDefault()}
                  // A click with no pointer behind it comes from a keyboard or screen reader, which can't hold.
                  onClick={(event) => event.detail === 0 && void finish(piece)}
                  className={`mt-3 min-h-12 touch-none rounded-full px-5 font-semibold text-page transition-transform duration-300 select-none ${holding ? 'scale-94' : ''}`}
                  style={{ background: colourOf(userId) }}
                >
                  {saving ? 'Saving…' : holding ? 'Keep holding' : 'Hold to finish'}
                </button>
              )}
            </div>
          ) : (
            <div className="animate-fade">
              <h1 className="text-5xl font-semibold tracking-tight sm:text-7xl">{circle.elder_name}</h1>
              <p role="status" className="mt-2 text-lg text-muted sm:text-xl">
                {!data ? (failed ? '' : 'One moment…') : whole ? 'The circle is whole.' : left ? `${left} ${left === 1 ? 'gap' : 'gaps'} left to close` : 'Nothing needed today'}
              </p>
              {pieces.length > 0 && !whole && <p aria-hidden="true" className="mt-1 text-sm text-muted/80">Slide around the circle</p>}
            </div>
          )}
        </div>
      </div>

      <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-muted">
        {members.map((member) => (
          <li key={member.user_id} className="flex items-center gap-2">
            <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: colourOf(member.user_id) }} />
            {member.full_name.split(' ')[0]}
          </li>
        ))}
        {next && <li className="basis-full text-sm">Next visit: {next.title}, {formatDayInline(next.starts_at)}</li>}
      </ul>

      <div className="grid grid-cols-2 gap-x-4 max-sm:text-sm sm:flex">
        <button className={ACTION} onClick={() => setSheet('pulse')}><Icon name="pulse" className="size-5 shrink-0 text-accent" />{circle.elder_name}’s day</button>
        <button className={ACTION} onClick={() => setSheet('note')}><Icon name="journal" className="size-5 shrink-0 text-accent" />Write a note</button>
        <Link className={ACTION} to="/stories"><Icon name="book" className="size-5 shrink-0 text-accent" />Memory book</Link>
        <Link className={ACTION} to="/together"><Icon name="circle" className="size-5 shrink-0 text-accent" />Show {circle.elder_name}</Link>
      </div>

      {sheet && (
        <Sheet label={sheet === 'pulse' ? 'CarePulse' : 'Write a note'} onClose={() => setSheet(null)}>
          {sheet === 'pulse' ? (
            <CarePulseCard circleId={circle.id} period={period} onPeriod={setPeriod} />
          ) : (
            <JournalForm circle={circle} onSaved={async () => {
              await reload()
              // Close, so they see their piece join the circle.
              setSheet(null)
            }} />
          )}
        </Sheet>
      )}
    </section>
  )
}
