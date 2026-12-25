import { Button } from './ui'

export function PageHeader({ title, action, onAction }: { title: string; action: string; onAction: () => void }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-4xl font-semibold">{title}</h1>
      <Button onClick={onAction}>{action}</Button>
    </div>
  )
}

export function EditLink({ of, onClick }: { of: string; onClick: () => void }) {
  return (
    <button aria-label={`Edit ${of}`} className="min-h-12 shrink-0 px-2 font-semibold text-accent underline-offset-4 hover:underline" onClick={onClick}>
      Edit
    </button>
  )
}
