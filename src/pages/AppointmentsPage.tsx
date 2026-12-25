import { useCallback, useState } from 'react'
import { Icon } from '../components/Icon'
import { EditLink, PageHeader } from '../components/PageHeader'
import { PersonSelect, RecordForm } from '../components/RecordForm'
import { ErrorNote, Field, TextArea } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useCircle } from '../lib/circle'
import { formatDay, formatTime, fromInput, groupByDay, startOfToday, toInput } from '../lib/dates'
import { friendlyError } from '../lib/errors'
import { supabase } from '../lib/supabase'
import type { Appointment, Membership } from '../lib/types'
import { useRecords } from '../lib/useRecords'

const COLUMNS = 'id, title, doctor, location, notes, starts_at, companion_id, created_by'

export function AppointmentsPage({ current }: { current: Membership }) {
  const userId = useAuth().user!.id
  const { nameOf } = useCircle()
  const [editing, setEditing] = useState<Appointment | 'new' | null>(null)
  const circleId = current.circle.id

  const load = useCallback(async () => {
    // Today's visits stay under "coming up" until the day is over.
    const today = startOfToday()
    const [upcoming, past] = await Promise.all([
      supabase.from('appointments').select(COLUMNS).eq('circle_id', circleId).gte('starts_at', today)
        .order('starts_at').overrideTypes<Appointment[], { merge: false }>(),
      supabase.from('appointments').select(COLUMNS).eq('circle_id', circleId).lt('starts_at', today)
        .order('starts_at', { ascending: false }).limit(20).overrideTypes<Appointment[], { merge: false }>(),
    ])
    if (upcoming.error) throw upcoming.error
    if (past.error) throw past.error
    return { upcoming: upcoming.data, past: past.data }
  }, [circleId])
  const { data, failed, reload } = useRecords(load)

  if (editing) {
    const visit = editing === 'new' ? null : editing
    const finish = async () => {
      await reload()
      setEditing(null)
    }
    return (
      <>
        <h1 className="mb-6 text-3xl font-semibold">{visit ? 'Edit visit' : 'Add a visit'}</h1>
        <RecordForm
          submitLabel={visit ? 'Save changes' : 'Add visit'}
          onCancel={() => setEditing(null)}
          onSave={async (read) => {
            const values = {
              title: read('title'),
              starts_at: fromInput(read('starts_at')!),
              doctor: read('doctor'),
              location: read('location'),
              companion_id: read('companion'),
              notes: read('notes'),
            }
            const { error } = visit
              ? await supabase.from('appointments').update(values).eq('id', visit.id).select('id').single()
              : await supabase.from('appointments').insert({ ...values, circle_id: circleId })
            if (error) return friendlyError(error)
            await finish()
          }}
          remove={
            visit && (visit.created_by === userId || current.role === 'coordinator')
              ? {
                  question: 'Delete this visit for everyone? This can’t be undone.',
                  run: async () => {
                    const { error } = await supabase.from('appointments').delete().eq('id', visit.id)
                    if (error) return friendlyError(error)
                    await finish()
                  },
                }
              : undefined
          }
        >
          <Field label="What is it for?" name="title" defaultValue={visit?.title} placeholder="Eye check-up" required maxLength={200} pattern=".*\S.*" autoComplete="off" />
          <Field label="Date and time" hint="India time" name="starts_at" type="datetime-local" defaultValue={visit ? toInput(visit.starts_at) : ''} required />
          <Field label="Doctor (optional)" name="doctor" defaultValue={visit?.doctor ?? ''} maxLength={120} autoComplete="off" />
          <Field label="Place (optional)" name="location" defaultValue={visit?.location ?? ''} maxLength={200} autoComplete="off" />
          <PersonSelect label="Who is going along?" name="companion" value={visit?.companion_id} nobody="Not decided yet" />
          <TextArea label="Notes (optional)" hint="Things to bring or ask" name="notes" defaultValue={visit?.notes ?? ''} maxLength={2000} />
        </RecordForm>
      </>
    )
  }

  const days = (visits: Appointment[]) => (
    <div className="space-y-5">
      {groupByDay(visits, (v) => v.starts_at).map(({ day, items }) => (
        <section key={day} className="animate-rise">
          <h3 className="mb-2 font-semibold text-muted">{formatDay(items[0].starts_at)}</h3>
          <ul className="card divide-y divide-line rounded-2xl">
            {items.map((visit) => (
              <li key={visit.id} className="flex items-start justify-between gap-3 px-5 py-4">
                <div className="min-w-0 wrap-break-word">
                  <p className="font-semibold">{formatTime(visit.starts_at)}, {visit.title}</p>
                  {(visit.doctor || visit.location) && (
                    <p className="flex items-center gap-2 text-muted"><Icon name="visits" className="size-5 shrink-0 text-accent" />{[visit.doctor, visit.location].filter(Boolean).join(', ')}</p>
                  )}
                  <p className="text-muted">
                    {visit.companion_id ? `${nameOf(visit.companion_id)} is going along` : 'Nobody going along yet'}
                  </p>
                  {visit.notes && <p className="mt-1 whitespace-pre-line">{visit.notes}</p>}
                </div>
                <EditLink of={visit.title} onClick={() => setEditing(visit)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )

  return (
    <>
      <PageHeader title="Visits" action="Add a visit" onAction={() => setEditing('new')} />
      <div className="space-y-8">
        {failed && <ErrorNote>We couldn’t load the latest visits. Check your connection and refresh the page.</ErrorNote>}
        {!data ? (
          !failed && <p role="status" className="text-muted">Loading visits…</p>
        ) : (
          <>
            {data.upcoming.length ? (
              days(data.upcoming)
            ) : (
              <p className="card animate-rise rounded-2xl p-5">Nothing coming up. Add doctor’s appointments and check-ups here.</p>
            )}
            {data.past.length > 0 && (
              <details>
                <summary className="min-h-12 cursor-pointer text-xl font-semibold">Past visits</summary>
                <div className="mt-3">{days(data.past)}</div>
              </details>
            )}
          </>
        )}
      </div>
    </>
  )
}
