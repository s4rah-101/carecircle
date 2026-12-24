import { useCallback } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../lib/auth'
import { useCircle } from '../lib/circle'
import { loadVisits } from '../lib/dashboard'
import { formatDay, formatTime, startOfToday } from '../lib/dates'
import { supabase } from '../lib/supabase'
import type { CareTask, Membership } from '../lib/types'
import { useRecords } from '../lib/useRecords'
import { useTaskToggle } from '../lib/useTaskToggle'
import { Icon } from './Icon'
import { JournalForm } from './JournalForm'
import { PhotoHero } from './PhotoHero'
import { LIST, TASK_COLUMNS, TaskRow } from './TaskRow'
import { ErrorNote } from './ui'

/** Only what someone needs during a visit: their tasks, a quick update, and what is next. */
export function CaregiverHome({ current, firstName }: { current: Membership; firstName: string }) {
  const userId = useAuth().user!.id
  const { nameOf } = useCircle()
  const { circle } = current

  const load = useCallback(async () => {
    const [pending, done, visits] = await Promise.all([
      supabase.from('care_tasks').select(TASK_COLUMNS).eq('circle_id', circle.id).eq('status', 'pending')
        .eq('assignee_id', userId).order('due_at', { ascending: true, nullsFirst: false })
        .overrideTypes<CareTask[], { merge: false }>(),
      // Today's finished tasks stay in view so a mistaken tap is easy to undo.
      supabase.from('care_tasks').select(TASK_COLUMNS).eq('circle_id', circle.id).eq('status', 'done')
        .eq('completed_by', userId).gte('completed_at', startOfToday()).order('completed_at', { ascending: false })
        .overrideTypes<CareTask[], { merge: false }>(),
      loadVisits(circle.id),
    ])
    if (pending.error) throw pending.error
    if (done.error) throw done.error
    return { tasks: [...pending.data, ...done.data], left: pending.data.length, visit: visits[0] }
  }, [circle.id, userId])
  const { data, failed, reload } = useRecords(load)
  const { toggle, saving, error } = useTaskToggle(reload)

  return (
    <>
      <PhotoHero small>
        <h1 className="text-4xl font-bold">Hello{firstName && `, ${firstName}`}</h1>
        <p className="text-lg">Looking after {circle.elder_name}</p>
      </PhotoHero>

      <section aria-labelledby="my-tasks">
        <h2 id="my-tasks" className="mb-3 text-2xl font-bold">Your tasks</h2>
        <div className="space-y-3">
          {error && <ErrorNote>{error}</ErrorNote>}
          {failed && <ErrorNote>We couldn’t load your tasks. Check your connection and refresh the page.</ErrorNote>}
          {!data ? (
            !failed && <p role="status" className="text-muted">Loading your tasks…</p>
          ) : (
            <>
              {data.left === 0 && (
                <p className="rounded-2xl bg-panel-strong p-5">
                  {data.tasks.length ? 'You’ve finished all your tasks. Thank you.' : 'You have no tasks right now.'}
                </p>
              )}
              {data.tasks.length > 0 && (
                <ul className={`${LIST} text-lg`}>
                  {data.tasks.map((task) => (
                    <TaskRow key={task.id} task={task} mine saving={saving === task.id} onToggle={() => toggle(task)} />
                  ))}
                </ul>
              )}
            </>
          )}
          <Link to="/tasks" className="inline-flex min-h-12 items-center font-semibold text-accent underline underline-offset-4">
            See everyone’s tasks
          </Link>
        </div>
      </section>

      <JournalForm circle={circle} />

      {data?.visit && (
        <Link to="/appointments" className="block rounded-2xl border border-line bg-panel p-5 wrap-break-word hover:bg-panel-strong">
          <h2 className="flex items-center gap-2 text-xl font-bold"><Icon name="visits" className="size-6 text-accent" />Next visit</h2>
          <p className="mt-1 text-lg">{data.visit.title}</p>
          <p className="text-muted">
            {formatDay(data.visit.starts_at)} at {formatTime(data.visit.starts_at)},{' '}
            {data.visit.companion_id === userId
              ? 'you are going along'
              : data.visit.companion_id ? `${nameOf(data.visit.companion_id)} is going along` : 'nobody going along yet'}
          </p>
        </Link>
      )}

      {circle.notes && (
        <section className="rounded-2xl border border-line bg-panel p-5 wrap-break-word">
          <h2 className="flex items-center gap-2 text-xl font-bold"><Icon name="journal" className="size-6 shrink-0 text-accent" />Good to know about {circle.elder_name}</h2>
          <p className="mt-1 whitespace-pre-line">{circle.notes}</p>
        </section>
      )}
    </>
  )
}
