import { useCallback, useState } from 'react'
import { PageHeader } from '../components/PageHeader'
import { PersonSelect, RecordForm } from '../components/RecordForm'
import { LIST, TASK_COLUMNS, TaskRow } from '../components/TaskRow'
import { ErrorNote, Field, TextArea } from '../components/ui'
import { useAuth } from '../lib/auth'
import { dayKey, endOfDay } from '../lib/dates'
import { friendlyError } from '../lib/errors'
import { useT } from '../lib/language'
import { supabase } from '../lib/supabase'
import type { CareTask, Membership } from '../lib/types'
import { useRecords } from '../lib/useRecords'
import { useTaskToggle } from '../lib/useTaskToggle'

export function TasksPage({ current }: { current: Membership }) {
  const t = useT()
  const userId = useAuth().user!.id
  const [editing, setEditing] = useState<CareTask | 'new' | null>(null)
  const circleId = current.circle.id

  const load = useCallback(async () => {
    const [pending, done] = await Promise.all([
      supabase.from('care_tasks').select(TASK_COLUMNS).eq('circle_id', circleId).eq('status', 'pending')
        .order('due_at', { ascending: true, nullsFirst: false }).overrideTypes<CareTask[], { merge: false }>(),
      supabase.from('care_tasks').select(TASK_COLUMNS).eq('circle_id', circleId).eq('status', 'done')
        .order('completed_at', { ascending: false }).limit(20).overrideTypes<CareTask[], { merge: false }>(),
    ])
    if (pending.error) throw pending.error
    if (done.error) throw done.error
    return { pending: pending.data, done: done.data }
  }, [circleId])
  const { data, failed, reload } = useRecords(load)
  const { toggle, saving, error } = useTaskToggle(reload)

  if (editing) {
    const task = editing === 'new' ? null : editing
    const finish = async () => {
      await reload()
      setEditing(null)
    }
    return (
      <>
        <h1 className="font-display mb-6 text-4xl font-bold">{t(task ? 'editTask' : 'addTask')}</h1>
        <RecordForm
          submitLabel={t(task ? 'saveChanges' : 'addTask')}
          onCancel={() => setEditing(null)}
          onSave={async (read) => {
            const due = read('due')
            const values = {
              title: read('title'),
              assignee_id: read('assignee'),
              due_at: due && endOfDay(due),
              notes: read('notes'),
            }
            const { error } = task
              ? await supabase.from('care_tasks').update(values).eq('id', task.id).select('id').single()
              : await supabase.from('care_tasks').insert({ ...values, circle_id: circleId })
            if (error) return friendlyError(error)
            await finish()
          }}
          remove={
            task && (task.created_by === userId || current.role === 'coordinator')
              ? {
                  question: t('cantUndo'),
                  run: async () => {
                    const { error } = await supabase.from('care_tasks').delete().eq('id', task.id)
                    if (error) return friendlyError(error)
                    await finish()
                  },
                }
              : undefined
          }
        >
          <Field label={t('whatDoing')} name="title" defaultValue={task?.title} placeholder={t('taskExample')} required maxLength={200} pattern=".*\S.*" autoComplete="off" />
          <PersonSelect label={t('whoDo')} name="assignee" value={task?.assignee_id} nobody={t('notDecided')} />
          <Field label={t('dueDate')} name="due" type="date" defaultValue={task?.due_at ? dayKey(task.due_at) : ''} />
          <TextArea label={t('notes')} name="notes" defaultValue={task?.notes ?? ''} maxLength={2000} />
        </RecordForm>
      </>
    )
  }

  const row = (task: CareTask) => (
    <TaskRow key={task.id} task={task} saving={saving === task.id} onToggle={() => toggle(task)} onEdit={() => setEditing(task)} />
  )
  return (
    <>
      <PageHeader icon="tasks" title={t('tasks')} action={t('addTask')} onAction={() => setEditing('new')} />
      <div className="space-y-6">
        {error && <ErrorNote>{error}</ErrorNote>}
        {failed && <ErrorNote>{t('loadFailed')}</ErrorNote>}
        {!data ? (
          !failed && <p role="status" className="text-muted">{t('loading')}</p>
        ) : (
          <>
            {data.pending.length ? (
              <ul className="animate-rise space-y-3">{data.pending.map(row)}</ul>
            ) : (
              <p className="card animate-rise rounded-3xl p-6 text-xl font-medium">
                {t(data.done.length ? 'allDone' : 'noTasks')}
              </p>
            )}
            {data.done.length > 0 && (
              <section>
                <h2 className="font-display mb-3 text-2xl font-bold">{t('recentlyDone')}</h2>
                <ul className={LIST}>{data.done.map(row)}</ul>
              </section>
            )}
          </>
        )}
      </div>
    </>
  )
}
