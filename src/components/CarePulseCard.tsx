import { useCallback, useEffect, useRef, useState } from 'react'
import type { CarePulse, Period, PulseLine } from '../../supabase/functions/carepulse/core.ts'
import { useCircle } from '../lib/circle'
import { formatWhen, periodStartDay } from '../lib/dates'
import { useLanguage, useT, type Language } from '../lib/language'
import { supabase } from '../lib/supabase'
import type { JournalEntry } from '../lib/types'
import { useRecords } from '../lib/useRecords'
import { Icon } from './Icon'
import { ListenButton } from './ListenButton'
import { Button, ErrorNote } from './ui'

const PERIODS: { value: Period; label: 'today' | 'thisWeek' }[] = [
  { value: 'daily', label: 'today' },
  { value: 'weekly', label: 'thisWeek' },
]

const LINK = 'text-left underline decoration-accent/60 decoration-2 underline-offset-4 hover:decoration-accent'

type Entries = Map<string, JournalEntry>
type ShownLine = PulseLine & Partial<Record<Language, string>>

/** A summary line that opens the journal entries it came from. */
function Line({ line, entries, language }: { line: ShownLine; entries: Entries; language: Language }) {
  const t = useT()
  const { nameOf } = useCircle()
  const [open, setOpen] = useState(false)
  return (
    <li>
      <button lang={language} aria-expanded={open} onClick={() => setOpen(!open)} className={`${LINK} min-h-12 text-lg`}>
        {line[language] ?? line.text}
      </button>
      {open && (
        <ul className="mt-2 space-y-2 border-l-4 border-accent pl-4">
          {line.sources.map((id) => {
            const entry = entries.get(id)!
            return (
              <li key={id}>
                <p className="text-sm text-muted">
                  {t('wrote', { name: nameOf(entry.author_id), when: formatWhen(entry.created_at) })}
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
  const t = useT()
  return (
    <section aria-labelledby="carepulse" className="card rounded-3xl p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="carepulse" className="flex items-center gap-2 font-display text-3xl font-bold"><Icon name="pulse" className="size-7 text-accent" />CarePulse</h2>
        <div role="group" aria-label={t('period')} className="flex rounded-full border border-line bg-field p-1">
          {PERIODS.map(({ value, label }) => (
            <button
              key={value}
              aria-pressed={period === value}
              onClick={() => onPeriod(value)}
              className={`min-h-11 rounded-full px-4 font-semibold transition duration-300 ${period === value ? 'bg-accent text-page' : 'text-muted hover:text-ink'}`}
            >
              {t(label)}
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
  const t = useT()
  const language = useLanguage()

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
    const said = (part: 'journal' | 'review') => sourced(content[part].map((line, i) => ({
      ...line,
      ...Object.fromEntries(Object.entries(content.translations ?? {}).map(([to, translation]) => [to, translation[part][i]])),
    })))
    return {
      pulse: { ...content, journal: said('journal'), review: said('review') },
      entries,
      generatedAt: generated_at,
      hasNewer: newer.data.length > 0,
    }
  }, [circleId, period])
  const { data, failed, reload } = useRecords(load)

  async function translate(to: Language) {
    setError('')
    if (to === 'en' || (data && data !== 'none yet' && data.pulse.translations?.[to])) return
    setTranslating(true)
    const { error } = await supabase.functions.invoke('carepulse', { body: { circle_id: circleId, period, language: to } })
    if (error) setError(t('translateFailed'))
    await reload()
    setTranslating(false)
  }

  // Someone reading in Tamil shouldn't have to find a button to read Tamil. Tried once; the button is for trying again.
  const tried = useRef('')
  const missing = data && data !== 'none yet' && data.pulse.written_by === 'ai' && language !== 'en' && !data.pulse.translations?.[language]
    ? `${language} ${data.generatedAt}` : ''
  useEffect(() => {
    if (!missing || busy || translating || tried.current === missing) return
    tried.current = missing
    void translate(language)
  })

  async function generate() {
    setBusy(true)
    setError('')
    setKept(false)
    const { data: result, error } = await supabase.functions.invoke<{ kept?: boolean; content?: CarePulse }>('carepulse', { body: { circle_id: circleId, period } })
    if (error) setError(t('summaryFailed'))
    else {
      await reload()
      setKept(result?.kept === true)
    }
    setBusy(false)
  }

  const upToDate = data !== null && data !== 'none yet' && !data.hasNewer
  const button = (
    <Button look={upToDate ? 'quiet' : 'primary'} disabled={busy || translating} onClick={generate}>
      {t(busy ? 'reading' : data !== 'none yet' ? 'updateSummary' : period === 'daily' ? 'writeToday' : 'writeWeek')}
    </Button>
  )

  if (!data) {
    return failed ? (
      <div className="mt-4"><ErrorNote>{t('loadFailed')}</ErrorNote></div>
    ) : (
      <div role="status" className="mt-5 space-y-3">
        <span className="sr-only">{t('loading')}</span>
        <Writing />
      </div>
    )
  }
  if (data === 'none yet') {
    return (
      <div className="mt-4 space-y-4">
        <p className="text-muted">{t('pulseIntro')}</p>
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
            <p className="mb-2 text-muted">{t('aiAway')}</p>
          )}
          <ul key={data.generatedAt + shown} className="space-y-2">
            {summary.map((line) => <Line key={line.text} line={line} entries={entries} language={shown} />)}
          </ul>
        </div>
      ) : (
        <p className="text-lg">{t(period === 'daily' ? 'nothingToday' : 'nothingWeek')}</p>
      )}
      {pulse.review.length > 0 && (
        <div className="rounded-2xl border border-accent/50 bg-accent/8 p-4">
          <h3 className="font-semibold text-accent">{t('worthReading')}</h3>
          <ul className="mt-1 space-y-2">
            {pulse.review.map((line) => <Line key={line.text} line={line} entries={entries} language={shown} />)}
          </ul>
        </div>
      )}
      {pulse.written_by === 'ai' && (
        <div className="flex flex-wrap items-center gap-3">
          {language !== shown && (
            <Button look="quiet" disabled={busy || translating} onClick={() => translate(language)}>
              {t(translating ? 'translating' : 'translate')}
            </Button>
          )}
          {!busy && !translating && (
            <ListenButton key={data.generatedAt + shown} language={shown} lines={[...summary, ...pulse.review].map((line) => line[shown] ?? line.text)} />
          )}
        </div>
      )}
      {error && <ErrorNote>{error}</ErrorNote>}
      <p role="status" className={kept ? 'rounded-xl bg-panel-strong px-4 py-3' : ''}>
        {kept && t('aiBusy')}
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {button}
        <p className="text-sm text-muted">
          {t(data.hasNewer ? 'newSince' : 'writtenAt', { when: formatWhen(data.generatedAt) })}
        </p>
      </div>
      <p className="text-sm text-muted">
        {[shown !== 'en' && t('translatedByAi'), pulse.written_by === 'ai' && t('writtenByAi'), t('notAdvice')].filter(Boolean).join(' ')}
      </p>
    </div>
  )
}
