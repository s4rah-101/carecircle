import { useCallback, useState } from 'react'
import { DateLeaf } from '../components/Banner'
import { Avatar } from '../components/Avatar'
import { EditLink, PageHeader } from '../components/PageHeader'
import { PersonSelect, RecordForm } from '../components/RecordForm'
import { ErrorNote, Field, TextArea } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useCircle } from '../lib/circle'
import { dateParts, formatDay, formatTime, fromInput, groupByDay, startOfToday, toInput } from '../lib/dates'
import { friendlyError } from '../lib/errors'
import { useT } from '../lib/language'
import { supabase } from '../lib/supabase'
import type { Appointment, Membership } from '../lib/types'
import { useRecords } from '../lib/useRecords'

const COLUMNS = 'id, title, doctor, location, notes, starts_at, companion_id, created_by'

export function AppointmentsPage({ current }: { current: Membership }) {
  const t = useT()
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
        <h1 className="font-display mb-6 text-4xl font-bold">{t(visit ? 'editVisit' : 'addVisit')}</h1>
        <RecordForm
          submitLabel={t(visit ? 'saveChanges' : 'addVisit')}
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
                  question: t('cantUndo'),
                  run: async () => {
                    const { error } = await supabase.from('appointments').delete().eq('id', visit.id)
                    if (error) return friendlyError(error)
                    await finish()
                  },
                }
              : undefined
          }
        >
          <Field label={t('whatFor')} name="title" defaultValue={visit?.title} placeholder={t('visitExample')} required maxLength={200} pattern=".*\S.*" autoComplete="off" />
          <Field label={t('dateTime')} hint={t('indiaTime')} name="starts_at" type="datetime-local" defaultValue={visit ? toInput(visit.starts_at) : ''} required />
          <Field label={t('doctor')} name="doctor" defaultValue={visit?.doctor ?? ''} maxLength={120} autoComplete="off" />
          <Field label={t('place')} name="location" defaultValue={visit?.location ?? ''} maxLength={200} autoComplete="off" />
          <PersonSelect label={t('whoGoing')} name="companion" value={visit?.companion_id} nobody={t('notDecided')} />
          <TextArea label={t('notes')} hint={t('bringOrAsk')} name="notes" defaultValue={visit?.notes ?? ''} maxLength={2000} />
        </RecordForm>
      </>
    )
  }

  const days = (visits: Appointment[]) => (
    <div className="space-y-5">
      {groupByDay(visits, (v) => v.starts_at).map(({ day, items }) => (
        <section key={day} className="animate-rise grid grid-cols-[auto_minmax(0,1fr)] gap-x-4">
          <DateLeaf parts={dateParts(items[0].starts_at)} className="bg-accent text-page" />
          <div>
          {/* The leaf already has the date; only today and its neighbours need a word. */}
          <h3 className={[t('today'), t('tomorrow'), t('yesterday')].includes(formatDay(items[0].starts_at)) ? 'mb-2 font-semibold text-accent' : 'sr-only'}>{formatDay(items[0].starts_at)}</h3>
          <ul className="card divide-y divide-line rounded-3xl">
            {items.map((visit) => (
              <li key={visit.id} className="flex items-start justify-between gap-x-3 px-5 py-4 max-sm:flex-col max-sm:pb-1">
                <div className="min-w-0 wrap-break-word">
                  <p className="font-display text-2xl leading-tight font-bold">{visit.title}</p>
                  <p className="mt-0.5 font-semibold">{formatTime(visit.starts_at)}</p>
                  {(visit.doctor || visit.location) && (
                    <p className="text-muted">{[visit.doctor, visit.location].filter(Boolean).join(', ')}</p>
                  )}
                  <p className="mt-2 flex items-center gap-2 font-medium">
                    {visit.companion_id && <Avatar id={visit.companion_id} name={nameOf(visit.companion_id)} className="size-6 text-sm" />}
                    {visit.companion_id ? t('isGoing', { name: nameOf(visit.companion_id) }) : t('nobodyGoing')}
                  </p>
                  {visit.notes && <p className="mt-2 whitespace-pre-line text-muted">{visit.notes}</p>}
                </div>
                <EditLink of={visit.title} onClick={() => setEditing(visit)} />
              </li>
            ))}
          </ul>
          </div>
        </section>
      ))}
    </div>
  )

  return (
    <>
      <PageHeader icon="visits" title={t('visits')} action={t('addVisit')} onAction={() => setEditing('new')} />
      <div className="space-y-8">
        {failed && <ErrorNote>{t('loadFailed')}</ErrorNote>}
        {!data ? (
          !failed && <p role="status" className="text-muted">{t('loading')}</p>
        ) : (
          <>
            {data.upcoming.length ? (
              days(data.upcoming)
            ) : (
              <p className="card animate-rise rounded-3xl p-6 text-lg font-medium">{t('noVisits')}</p>
            )}
            {data.past.length > 0 && (
              <details>
                <summary className="min-h-12 font-display cursor-pointer text-2xl font-bold">{t('pastVisits')}</summary>
                <div className="mt-3">{days(data.past)}</div>
              </details>
            )}
          </>
        )}
      </div>
    </>
  )
}
