import { useCallback, useState } from 'react'
import type { CarePulse, Period, PulseLine } from '../../supabase/functions/carepulse/core.ts'
import { useCircle } from '../lib/circle'
import { formatDayInline, formatTime, periodStartDay } from '../lib/dates'
import { LANGUAGES, useLanguage, type Language } from '../lib/language'
import { supabase } from '../lib/supabase'
import type { JournalEntry } from '../lib/types'
import { useRecords } from '../lib/useRecords'
import { Icon } from './Icon'
import { LanguagePicker } from './LanguagePicker'
import { ListenButton } from './ListenButton'
import { Button, ErrorNote } from './ui'

const PERIODS: { value: Period; label: string }[] = [
  { value: 'daily', label: 'Today' },
  { value: 'weekly', label: 'This week' },
]

const LINK = 'text-left underline decoration-accent/60 decoration-2 underline-offset-4 hover:decoration-accent'

type Entries = Map<string, JournalEntry>
type ShownLine = PulseLine & Partial<Record<Language, string>>

/** A summary line that opens the journal entries it came from. */
function Line({ line, entries, language }: { line: ShownLine; entries: Entries; language: Language }) {
  const { nameOf } = useCircle()
  const [open, setOpen] = useState(false)
  return (
    <li>
      <button lang={language} aria-expanded={open} onClick={() => setOpen(!open)} className={`${LINK} min-h-12 text-lg`}>
        {line[language] ?? line.text}
      </button>
      {open && (
        <ul className="mt-2 space-y-2 border-l-4 border-marigold pl-4">
          {line.sources.map((id) => {
            const entry = entries.get(id)!
            return (
              <li key={id}>
                <p className="text-sm text-muted">
                  {nameOf(entry.author_id)} wrote, {formatDayInline(entry.created_at)} at {formatTime(entry.created_at)}
                </p>
                <p className="whitespace-pre-line wrap-break-word">{entry.body}</p>
              </li>
            )
          })}
        </ul>
      )}
    </li>
  )
}

export function CarePulseCard({ circleId, period, onPeriod }: { circleId: string; period: Period; onPeriod: (period: Period) => void }) {
  return (
    <section aria-labelledby="carepulse" className="card rounded-3xl p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="carepulse" className="flex items-center gap-2 text-2xl font-semibold"><Icon name="pulse" className="size-7 text-accent" />CarePulse</h2>
        <div role="group" aria-label="Period" className="flex rounded-full border border-line bg-field p-1">
          {PERIODS.map(({ value, label }) => (
            <button
              key={value}
              aria-pressed={period === value}
              onClick={() => onPeriod(value)}
              className={`min-h-11 rounded-full px-4 font-semibold transition duration-300 ${period === value ? 'bg-accent text-page' : 'text-muted hover:text-ink'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <Summary key={`${circleId}:${period}`} circleId={circleId} period={period} />
    </section>
  )
}

/** Lines of light, where the words will be. */
const Writing = () => (
  <span aria-hidden="true" className="block space-y-3">
    {['w-full', 'w-11/12', 'w-2/3'].map((width) => <span key={width} className={`skeleton block h-5 rounded-full ${width}`} />)}
  </span>
)

function Summary({ circleId, period }: { circleId: string; period: Period }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [kept, setKept] = useState(false)
  const [translating, setTranslating] = useState(false)
  const [language] = useLanguage()

  const load = useCallback(async () => {
    const saved = await supabase
      .from('carepulse_summaries')
      .select('content, generated_at')
      .eq('circle_id', circleId)
      .eq('period', period)
      .eq('period_start', periodStartDay(period))
      .maybeSingle()
      .overrideTypes<{ content: CarePulse; generated_at: string }, { merge: false }>()
    if (saved.error) throw saved.error
    if (!saved.data) return 'none yet'

    const { content, generated_at } = saved.data
    const ids = [...new Set([...content.journal, ...content.review].flatMap((line) => line.sources))]
    const [sources, newer] = await Promise.all([
      supabase.from('journal_entries').select('id, author_id, category, body, created_at').in('id', ids)
        .overrideTypes<JournalEntry[], { merge: false }>(),
      supabase.from('journal_entries').select('id').eq('circle_id', circleId).gt('created_at', generated_at).limit(1),
    ])
    if (sources.error) throw sources.error
    if (newer.error) throw newer.error
    const entries: Entries = new Map(sources.data.map((entry) => [entry.id, entry]))
    // Never show a line whose source can no longer be opened.
    const sourced = (lines: ShownLine[]) => lines.filter((line) => line.sources.every((id) => entries.has(id)))
    const { hi, gu } = content.translations ?? {}
    const said = (part: 'journal' | 'review') => sourced(content[part].map((line, i) => ({ ...line, hi: hi?.[part][i], gu: gu?.[part][i] })))
    return {
      pulse: { ...content, journal: said('journal'), review: said('review') },
      entries,
      generatedAt: generated_at,
      hasNewer: newer.data.length > 0,
    }
  }, [circleId, period])
  const { data, failed, reload } = useRecords(load)

  async function translate(to: Language, fresh = false) {
    setError('')
    if (to === 'en' || (!fresh && data && data !== 'none yet' && data.pulse.translations?.[to])) return
    setTranslating(true)
    const { error } = await supabase.functions.invoke('carepulse', { body: { circle_id: circleId, period, language: to } })
    if (error) setError(`We couldn’t translate this into ${LANGUAGES[to].name} just now, so it’s still in English. Try again in a minute.`)
    await reload()
    setTranslating(false)
  }

  async function generate() {
    setBusy(true)
    setError('')
    setKept(false)
    const { data: result, error } = await supabase.functions.invoke<{ kept?: boolean; content?: CarePulse }>('carepulse', { body: { circle_id: circleId, period } })
    if (error) setError('We couldn’t write the summary just now. Try again in a minute.')
    else {
      await reload()
      setKept(result?.kept === true)
    }
    setBusy(false)
    if (!error && !result?.kept && language !== 'en' && result?.content?.written_by === 'ai') await translate(language, true)
  }

  const name = period === 'daily' ? 'today’s summary' : 'this week’s summary'
  const upToDate = data !== null && data !== 'none yet' && !data.hasNewer
  const button = (
    <Button look={upToDate ? 'quiet' : 'primary'} disabled={busy || translating} onClick={generate}>
      {busy ? 'Reading the updates…' : data !== 'none yet' ? 'Update summary' : `Write ${name}`}
    </Button>
  )

  if (!data) {
    return failed ? (
      <div className="mt-4"><ErrorNote>We couldn’t load CarePulse. Check your connection and refresh the page.</ErrorNote></div>
    ) : (
      <div role="status" className="mt-5 space-y-3">
        <span className="sr-only">Loading CarePulse…</span>
        <Writing />
      </div>
    )
  }
  if (data === 'none yet') {
    return (
      <div className="mt-4 space-y-4">
        <p className="text-muted">A short summary of what everyone wrote in the journal.</p>
        {busy && <Writing />}
        {error && <ErrorNote>{error}</ErrorNote>}
        {button}
      </div>
    )
  }

  const { pulse, entries } = data
  // With few entries the two lists can say the same thing. Once is enough.
  const shown = language !== 'en' && pulse.translations?.[language] ? language : 'en'
  const summary = pulse.journal.filter((line) => !pulse.review.some((other) => other.text === line.text))
  return (
    <div className={`mt-4 space-y-5 ${busy || translating ? 'animate-pulse' : ''}`}>
      {pulse.journal.length + pulse.review.length > 0 ? (
        <div>
          {pulse.written_by === 'quotes' && (
            <p className="mb-2 text-muted">The AI summary isn’t available right now, so here are the latest updates as written.</p>
          )}
          <ul key={data.generatedAt + shown} className="space-y-2">
            {summary.map((line) => <Line key={line.text} line={line} entries={entries} language={shown} />)}
          </ul>
        </div>
      ) : (
        <p className="text-lg">No journal updates were recorded {period === 'daily' ? 'today' : 'this week'}.</p>
      )}
      {pulse.review.length > 0 && (
        <div className="rounded-2xl border border-marigold/50 bg-marigold/8 p-4">
          <h3 className="font-semibold text-marigold">Worth reading in full</h3>
          <ul className="mt-1 space-y-2">
            {pulse.review.map((line) => <Line key={line.text} line={line} entries={entries} language={shown} />)}
          </ul>
        </div>
      )}
      {pulse.written_by === 'ai' && (
        <div className="flex flex-wrap items-center gap-3">
          <LanguagePicker label="Read CarePulse in" disabled={busy || translating} onPick={(to) => translate(to)} />
          {language !== shown && (
            <Button look="quiet" disabled={busy || translating} onClick={() => translate(language)}>
              {translating ? 'Translating…' : `Translate to ${LANGUAGES[language].name}`}
            </Button>
          )}
          {!busy && !translating && (
            <ListenButton key={data.generatedAt + shown} language={shown} lines={[...summary, ...pulse.review].map((line) => line[shown] ?? line.text)} />
          )}
        </div>
      )}
      {error && <ErrorNote>{error}</ErrorNote>}
      <p role="status" className={kept ? 'rounded-xl bg-panel-strong px-4 py-3' : ''}>
        {kept && 'The AI is busy right now, so this is still the earlier summary. Try again in a minute.'}
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {button}
        <p className="text-sm text-muted">
          {data.hasNewer ? 'There are new journal updates since ' : 'Written '}
          {formatDayInline(data.generatedAt)} at {formatTime(data.generatedAt)}
        </p>
      </div>
      <p className="text-sm text-muted">
        {shown !== 'en' && 'Translated by AI, so check the English if something seems odd. '}
        {pulse.written_by === 'ai' && 'Written by AI from your family’s journal. Tap a line to see the original. '}
        CarePulse isn’t medical advice. If something worries you, speak to a doctor.
      </p>
    </div>
  )
}
