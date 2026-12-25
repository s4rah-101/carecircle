import { useCallback, useState } from 'react'
import { Avatar } from '../components/Avatar'
import { JournalForm } from '../components/JournalForm'
import { Button, ConfirmButton, ErrorNote } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useCircle } from '../lib/circle'
import { formatDay, formatTime, groupByDay } from '../lib/dates'
import { friendlyError } from '../lib/errors'
import { supabase } from '../lib/supabase'
import { CATEGORIES, type JournalEntry, type Membership } from '../lib/types'
import { useRecords } from '../lib/useRecords'

const PAGE = 30

export function JournalPage({ current }: { current: Membership }) {
  const userId = useAuth().user!.id
  const { nameOf } = useCircle()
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
      <h1 className="mb-6 text-4xl font-semibold">Journal</h1>
      <JournalForm circle={circle} onSaved={reload} />

      <div className="mt-8 space-y-6">
        {error && <ErrorNote>{error}</ErrorNote>}
        {failed && <ErrorNote>We couldn’t load the latest updates. Check your connection and refresh the page.</ErrorNote>}
        {!data ? (
          !failed && <p role="status" className="text-muted">Loading updates…</p>
        ) : data.entries.length === 0 ? (
          <p className="text-muted">No updates yet. The first one will show up here.</p>
        ) : (
          groupByDay(data.entries, (e) => e.created_at).map(({ day, items }) => (
            <section key={day}>
              <h2 className="mb-2 text-xl font-semibold">{formatDay(items[0].created_at)}</h2>
              <ul className="animate-rise divide-y divide-line">
                {items.map((entry) => (
                  <li key={entry.id} className="flex gap-4 py-5 wrap-break-word">
                    <Avatar id={entry.author_id} name={nameOf(entry.author_id)} />
                    <div className="min-w-0 flex-1">
                    <p className="text-muted">
                      <span className="font-semibold text-ink">{nameOf(entry.author_id)}</span>, {formatTime(entry.created_at)}
                      {entry.category !== 'general' && `, ${CATEGORIES[entry.category].toLowerCase()}`}
                    </p>
                    <p className="mt-1 text-lg whitespace-pre-line">{entry.body}</p>
                    {entry.author_id === userId && (
                      <div className="mt-1 -ml-2">
                        <ConfirmButton label="Delete" question="Delete your update for everyone? This can’t be undone." confirmLabel="Delete" onConfirm={() => remove(entry.id)} />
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
          <Button look="quiet" onClick={() => setLimit((n) => n + PAGE)}>Show older updates</Button>
        )}
      </div>
    </>
  )
}
