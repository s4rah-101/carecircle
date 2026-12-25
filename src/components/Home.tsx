import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { Link } from 'react-router'
import type { Period } from '../../supabase/functions/carepulse/core.ts'
import { useAuth } from '../lib/auth'
import { useCircle } from '../lib/circle'
import { loadDashboard } from '../lib/dashboard'
import { dateParts, formatDayInline, formatTime, formatWhen, greeting } from '../lib/dates'
import { useT } from '../lib/language'
import { pieceAt, piecesFor, type Piece } from '../lib/ring'
import { loadStories, questionFor, sayQuestion } from '../lib/stories'
import type { Membership } from '../lib/types'
import { useRecords } from '../lib/useRecords'
import { useTaskToggle } from '../lib/useTaskToggle'
import { DateLeaf, Ripples } from './Banner'
import { CarePulseCard } from './CarePulseCard'
import { Icon } from './Icon'
import { JournalForm } from './JournalForm'
import { Ring, type Mark } from './Ring'
import { Sheet } from './Sheet'
import { buttonClass, ErrorNote } from './ui'

const HOLD = 800
/** A tiny tap under the finger, on phones that can. Browsers refuse it before the first touch. */
const buzz = (ms: number) => navigator.userActivation?.hasBeenActive && navigator.vibrate?.(ms)
const TILE = 'group relative flex min-h-36 flex-col justify-between gap-3 overflow-hidden rounded-[1.75rem] p-4 text-left text-page transition duration-300 hover:-translate-y-1 hover:shadow-[0_1rem_2.5rem_#0007] active:scale-98 sm:p-5'
const TILE_TITLE = 'font-display block text-xl leading-tight font-bold sm:text-2xl'

/** Home is one circle. Slide around it to see what today needs, and hold to do your part. */
export function Home({ current, firstName }: { current: Membership; firstName: string }) {
  const t = useT()
  const userId = useAuth().user!.id
  const { members, nameOf, colourOf } = useCircle()
  const { circle } = current
  const { data, failed, reload } = useRecords(useCallback(async () => {
    const [today, stories] = await Promise.all([loadDashboard(circle.id), loadStories(circle.id)])
    return { ...today, stories }
  }, [circle.id]))
  const { toggle, saving, error } = useTaskToggle(reload)
  const [picked, setPicked] = useState<string | null>(null)
  const [holding, setHolding] = useState(false)
  const [burst, setBurst] = useState(false)
  const [sheet, setSheet] = useState<'pulse' | 'note' | null>(null)
  const [period, setPeriod] = useState<Period>('daily')
  const timer = useRef(0)
  const holdButton = useRef<HTMLButtonElement>(null)

  // A caregiver sees their own part; the family sees everyone's.
  const { pieces, left, whole } = data ? piecesFor(data, current.role === 'caregiver' ? userId : undefined) : { pieces: [], left: 0, whole: false }
  const piece = pieces.find((p) => p.id === picked)
  const next = data?.visits[0]
  const latest = data?.updates[0]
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
    if (!task.closed) {
      setBurst(true)
      window.setTimeout(() => setBurst(false), 1200)
    }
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

  /** The badge on each piece: whose it is, or a plus while nobody has it. */
  const markFor = (p: Piece): Mark => ({
    ...(p.kind === 'visit' ? { icon: 'visits' } : p.by ? { letter: first(p.by).charAt(0).toUpperCase() } : { icon: 'plus' }),
    colour: p.by ? colourOf(p.by) : null,
    solid: p.closed,
  })

  const about = (p: Piece) => {
    if (p.kind === 'visit') return `${formatWhen(p.when!)}. ${t('nobodyGoing')}`
    if (p.closed) return `${first(p.by)}, ${formatWhen(p.when!)}`
    const due = p.when && t(Date.parse(p.when) < data!.loadedAt.getTime() ? 'overdueDay' : 'dueDay', { day: formatDayInline(p.when) })
    return [p.by ? first(p.by) : t('nobodyHas'), due].filter(Boolean).join('. ')
  }

  return (
    <section
      aria-label={t('circleToday', { name: circle.elder_name })}
      className="grid items-center gap-x-14 gap-y-7 lg:min-h-[calc(100svh-10rem)] lg:grid-cols-[auto_minmax(0,1fr)]"
      onKeyDown={(event) => event.key === 'Escape' && !sheet && pick(null)}
    >
      <div className="flex flex-col items-center gap-5 text-center lg:row-span-2">
        <div className="relative w-[min(88vw,27rem)] shrink-0 lg:w-[min(42vw,68svh,33rem)]">
          <Ring
            whole={whole}
            burst={burst}
            className={whole ? 'whole' : ''}
            arcs={pieces.map((p) => ({
              key: p.id,
              colour: p.closed ? colourOf(p.by) : null,
              loose: p.loose,
              mark: markFor(p),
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
                <button onFocus={() => pick(p.id)} onClick={() => holdButton.current?.focus()}>{p.title || t('aNote')}. {about(p)}</button>
              </li>
            ))}
          </ul>

          <div className="pointer-events-none absolute inset-[18%] flex flex-col items-center justify-center *:pointer-events-auto">
            {piece ? (
              <div key={piece.id} className="animate-fade flex w-full flex-col items-center wrap-break-word">
                <h2 className="font-display line-clamp-3 text-2xl leading-tight font-bold sm:text-4xl">{piece.kind === 'note' ? t('wroteNote', { name: first(piece.by) }) : piece.title}</h2>
                <p className={`mt-1.5 text-sm sm:text-base ${piece.loose ? 'text-accent' : 'text-muted'}`}>{piece.kind === 'note' ? formatWhen(piece.when!) : about(piece)}</p>
                {piece.notes && <p className="mt-1 line-clamp-2 text-sm text-muted">{piece.notes}</p>}
                {piece.kind === 'note' && <Link to="/journal" className="mt-3 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{t('readIt')}</Link>}
                {piece.kind === 'visit' && <Link to="/appointments" className="mt-3 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{t('chooseSomeone')}</Link>}
                {piece.kind === 'task' && piece.closed && (
                  <button disabled={saving !== ''} onClick={() => void finish(piece)} className="mt-3 min-h-11 px-3 font-semibold text-muted underline underline-offset-4 hover:text-ink">{t('undo')}</button>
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
                    {t(saving ? 'saving' : holding ? 'keepHolding' : 'holdToFinish')}
                  </button>
                )}
              </div>
            ) : (
              <div className="animate-fade">
                <h1 className="font-display text-6xl leading-none font-bold wrap-anywhere sm:text-8xl">{circle.elder_name}</h1>
                <p role="status" className="mt-1 text-lg font-medium sm:text-2xl">
                  {!data ? (failed ? '' : t('loading')) : t(whole ? 'whole' : left > 1 ? 'manyLeft' : left ? 'oneLeft' : 'nothingNeeded', { n: left })}
                </p>
                {pieces.length > 0 && !whole && <p aria-hidden="true" className="mt-1 text-sm text-muted/80">{t('slide')}</p>}
              </div>
            )}
          </div>
        </div>
        <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 font-medium">
          {members.map((member) => (
            <li key={member.user_id} className="flex items-center gap-2">
              <span aria-hidden="true" className="size-3.5 rounded-full" style={{ background: colourOf(member.user_id) }} />
              {member.full_name.split(' ')[0]}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 max-lg:order-first max-lg:justify-center lg:self-end">
        <p className="font-display text-3xl leading-tight font-bold sm:text-5xl">{greeting()}{firstName && `, ${firstName}`}</p>
        <button className={`${buttonClass()} gap-2 max-lg:hidden`} onClick={() => setSheet('note')}><Icon name="mic" className="size-5 shrink-0" />{t('writeNote')}</button>
        {failed && <ErrorNote>{t('loadFailed')}</ErrorNote>}
        {error && <ErrorNote>{error}</ErrorNote>}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:self-start">
        <button className={`${buttonClass()} col-span-2 min-h-14 gap-2 text-lg lg:hidden`} onClick={() => setSheet('note')}><Icon name="mic" className="size-6 shrink-0" />{t('writeNote')}</button>

        <Link to="/appointments" className={`${TILE} col-span-2 min-h-0! bg-sky`}>
          <Ripples className="-right-10 -bottom-16 size-52 opacity-14" />
          {next ? (
            <span className="relative flex items-center gap-4">
              <DateLeaf parts={dateParts(next.starts_at)} className="bg-page text-sky" />
              <span className="min-w-0 wrap-break-word">
                <span className="block font-semibold">{t('visits')}</span>
                <span className={TILE_TITLE}>{next.title}</span>
                <span className="mt-1 block font-medium">{formatTime(next.starts_at)}. {next.companion_id ? t('isGoing', { name: first(next.companion_id) }) : t('nobodyGoing')}</span>
              </span>
            </span>
          ) : (
            <span className="relative flex items-center gap-4">
              <Icon name="visits" className="size-9 shrink-0" />
              <span><span className={TILE_TITLE}>{t('visits')}</span>{data && <span className="mt-1 line-clamp-2 font-medium">{t('noVisits')}</span>}</span>
            </span>
          )}
        </Link>

        <button className={`${TILE} bg-rose`} onClick={() => setSheet('pulse')}>
          <Ripples className="-right-14 -bottom-14 size-40 opacity-14" />
          <Icon name="pulse" className="relative size-9" />
          <span className="relative">
            <span className={TILE_TITLE}>{t('personsDay', { name: circle.elder_name })}</span>
            {data && <span className="mt-1 line-clamp-3 font-medium">{latest ? t('wrote', { name: first(latest.author_id), when: formatWhen(latest.created_at) }) : t('pulseIntro')}</span>}
          </span>
        </button>

        <Link to="/stories" className={`${TILE} bg-leaf`}>
          <Ripples className="-right-14 -bottom-14 size-40 opacity-14" />
          <Icon name="book" className="relative size-9" />
          <span className="relative">
            <span className={TILE_TITLE}>{t('memoryBook')}</span>
            {data && <span className="mt-1 line-clamp-3 font-medium">{sayQuestion(questionFor(data.stories.map((story) => story.question), new Date()))}</span>}
          </span>
        </Link>

        <Link to="/together" className="group col-span-2 flex min-h-16 items-center gap-4 rounded-full border border-line bg-panel py-2 pr-5 pl-2.5 transition duration-300 hover:bg-panel-strong active:scale-98">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-page"><Icon name="heart" className="size-6" /></span>
          <span className="font-display min-w-0 grow text-xl leading-tight font-bold">{t('show', { name: circle.elder_name })}</span>
          <Icon name="arrow" className="size-6 shrink-0 text-accent transition-transform duration-300 group-hover:translate-x-1.5" />
        </Link>
      </div>

      {sheet && (
        <Sheet label={sheet === 'pulse' ? 'CarePulse' : t('writeNote')} onClose={() => setSheet(null)}>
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
