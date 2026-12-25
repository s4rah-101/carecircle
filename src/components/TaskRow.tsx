import { useCircle } from '../lib/circle'
import { formatDayInline } from '../lib/dates'
import type { CareTask } from '../lib/types'
import { Avatar } from './Avatar'
import { EditLink } from './PageHeader'
import { useT } from '../lib/language'

export const TASK_COLUMNS = 'id, title, notes, assignee_id, due_at, status, completed_at, completed_by, created_by'
export const LIST = 'card animate-rise divide-y divide-line rounded-3xl'

export function TaskRow({
  task,
  saving,
  onToggle,
  onEdit,
}: {
  task: CareTask
  saving: boolean
  onToggle: () => void
  onEdit?: () => void
}) {
  const t = useT()
  const { nameOf, colourOf } = useCircle()
  const done = task.status === 'done'
  const overdue = !done && task.due_at !== null && new Date(task.due_at) < new Date()
  return (
    <li className={`flex items-start gap-3 px-4 ${done ? 'py-2.5' : 'card rounded-3xl py-4 transition-colors duration-300 hover:bg-panel-strong sm:px-5'}`}>
      <button
        role="checkbox"
        aria-checked={done}
        aria-label={task.title}
        disabled={saving}
        onClick={onToggle}
        className="group -m-1 mr-0 grid size-13 shrink-0 place-items-center disabled:animate-pulse"
      >
        <span
          className={`grid place-items-center rounded-full border-3 ${done ? 'size-8' : 'size-10'} transition duration-300 ${done ? '' : 'border-accent/60 group-hover:border-accent group-hover:bg-accent/25'}`}
          style={done ? { background: colourOf(task.completed_by), borderColor: colourOf(task.completed_by) } : undefined}
        >
          {done && (
            <svg viewBox="0 0 24 24" className="animate-fade size-4" fill="none" stroke="var(--color-page)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12l5 5L20 6" /></svg>
          )}
        </span>
      </button>
      <div className="min-w-0 flex-1 py-1.5 wrap-break-word">
        <p className={done ? 'font-medium' : 'font-display text-2xl leading-tight font-bold'}>{task.title}</p>
        <p className={`flex items-center gap-2 ${done ? 'text-muted' : 'mt-1 font-medium'}`}>
          {!done && task.assignee_id && <Avatar id={task.assignee_id} name={nameOf(task.assignee_id)} className="size-6 text-sm" />}
          {done ? (
            <>{t('doneBy', { name: nameOf(task.completed_by) })}{task.completed_at && `, ${formatDayInline(task.completed_at)}`}</>
          ) : (
            task.assignee_id ? nameOf(task.assignee_id) : t('nobodyHas')
          )}
        </p>
        {!done && task.due_at && (
          <p className={`mt-2 w-fit rounded-full px-3 py-0.5 font-semibold ${overdue ? 'bg-alert text-page' : 'bg-panel-strong'}`}>
            {t(overdue ? 'overdueDay' : 'dueDay', { day: formatDayInline(task.due_at) })}
          </p>
        )}
        {task.notes && !done && <p className="mt-2 whitespace-pre-line text-muted">{task.notes}</p>}
      </div>
      {!done && onEdit && <EditLink of={task.title} onClick={onEdit} />}
    </li>
  )
}
