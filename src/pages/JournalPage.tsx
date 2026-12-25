import { useCallback, useState } from 'react'
import { Avatar } from '../components/Avatar'
import { Banner } from '../components/Banner'
import { JournalForm } from '../components/JournalForm'
import { Button, ConfirmButton, ErrorNote } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useCircle } from '../lib/circle'
import { formatDay, formatTime, groupByDay } from '../lib/dates'
import { friendlyError } from '../lib/errors'
import { useT } from '../lib/language'
import { supabase } from '../lib/supabase'
import { type JournalEntry, type Membership } from '../lib/types'
import { useRecords } from '../lib/useRecords'

const PAGE = 30

export function JournalPage({ current }: { current: Membership }) {
  const t = useT()
  const userId = useAuth().user!.id
  const { nameOf, colourOf } = useCircle()
  const [limit, setLimit] = useState(PAGE)
  const [error, setError] = useState('')
  const { circle } = current

  const load = useCallback(async () => {
    // One extra row tells us whether there is anything older.
    const { data, error } = await supabase
      .from('journal_entries')
      .select('id, author_id, category, body, created_at')
      .eq('circle_id', circle.id)
      .order('created_at', { ascending: false })
      .limit(limit + 1)
      .overrideTypes<JournalEntry[], { merge: false }>()
    if (error) throw error
    return { entries: data.slice(0, limit), hasOlder: data.length > limit }
  }, [circle.id, limit])
  const { data, failed, reload } = useRecords(load)

  async function remove(id: string) {
    setError('')
    const { error } = await supabase.from('journal_entries').delete().eq('id', id)
    if (error) setError(friendlyError(error))
    await reload()
  }

  return (
    <>
      <Banner icon="journal" title={t('journal')} />
      <JournalForm circle={circle} onSaved={reload} />

      <div className="mt-8 space-y-6">
        {error && <ErrorNote>{error}</ErrorNote>}
        {failed && <ErrorNote>{t('loadFailed')}</ErrorNote>}
        {!data ? (
          !failed && <p role="status" className="text-muted">{t('loading')}</p>
        ) : data.entries.length === 0 ? (
          <p className="text-muted">{t('noUpdates')}</p>
        ) : (
          groupByDay(data.entries, (e) => e.created_at).map(({ day, items }) => (
            <section key={day}>
              <h2 className="font-display mb-3 text-2xl font-bold">{formatDay(items[0].created_at)}</h2>
              <ul className="animate-rise space-y-4">
                {items.map((entry) => (
                  <li key={entry.id} className="flex gap-3 wrap-break-word">
                    <Avatar id={entry.author_id} name={nameOf(entry.author_id)} className="size-11 text-lg" />
                    {/* Tinted with the colour of whoever wrote it. */}
                    <div className="min-w-0 flex-1 rounded-3xl rounded-tl-md px-5 py-4" style={{ background: `color-mix(in oklab, ${colourOf(entry.author_id)} 16%, var(--color-panel))` }}>
                    <p className="text-muted">
                      <span className="font-semibold text-ink">{nameOf(entry.author_id)}</span>, {formatTime(entry.created_at)}
                      {entry.category !== 'general' && `, ${t(entry.category).toLowerCase()}`}
                    </p>
                    <p className="mt-1 text-xl leading-snug font-medium whitespace-pre-line">{entry.body}</p>
                    {entry.author_id === userId && (
                      <div className="mt-1 -ml-2">
                        <ConfirmButton label={t('remove')} question={t('cantUndo')} confirmLabel={t('remove')} onConfirm={() => remove(entry.id)} />
                      </div>
                    )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
        {data?.hasOlder && (
          <Button look="quiet" onClick={() => setLimit((n) => n + PAGE)}>{t('older')}</Button>
        )}
      </div>
    </>
  )
}
