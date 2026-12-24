import { useCircle } from '../lib/circle'
import { formatDayInline } from '../lib/dates'
import type { CareTask } from '../lib/types'
import { EditLink } from './PageHeader'

export const TASK_COLUMNS = 'id, title, notes, assignee_id, due_at, status, completed_at, completed_by, created_by'
export const LIST = 'divide-y divide-line rounded-2xl border border-line bg-panel'

export function TaskRow({
  task,
  saving,
  onToggle,
  onEdit,
  mine = false,
}: {
  task: CareTask
  saving: boolean
  onToggle: () => void
  onEdit?: () => void
  /** On a person's own list there is no need to repeat their name. */
  mine?: boolean
}) {
  const { nameOf } = useCircle()
  const done = task.status === 'done'
  const overdue = !done && task.due_at !== null && new Date(task.due_at) < new Date()
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <button
        role="checkbox"
        aria-checked={done}
        aria-label={task.title}
        disabled={saving}
        onClick={onToggle}
        className="-m-1 grid size-12 shrink-0 place-items-center disabled:opacity-50"
      >
        <span className={`grid size-7 place-items-center rounded-full border-2 border-accent ${done ? 'bg-accent' : ''}`}>
          {done && (
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="var(--color-page)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 12l5 5L20 6" />
            </svg>
          )}
        </span>
      </button>
      <div className="min-w-0 flex-1 py-1.5 wrap-break-word">
        <p className={done ? 'text-muted' : 'font-semibold'}>{task.title}</p>
        {!mine && (
          <p className="text-muted">
            {done ? (
              <>Done by {nameOf(task.completed_by)}{task.completed_at && `, ${formatDayInline(task.completed_at)}`}</>
            ) : (
              task.assignee_id ? nameOf(task.assignee_id) : 'Nobody assigned yet'
            )}
          </p>
        )}
        {!done && task.due_at && (
          <p className={overdue ? 'font-semibold text-alert' : 'text-muted'}>
            {overdue ? 'Overdue since ' : 'Due '}
            {formatDayInline(task.due_at)}
          </p>
        )}
        {task.notes && !done && <p className="mt-1 whitespace-pre-line">{task.notes}</p>}
      </div>
      {!done && onEdit && <EditLink of={task.title} onClick={onEdit} />}
    </li>
  )
}
