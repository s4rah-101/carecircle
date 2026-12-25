import { useState, type ComponentProps, type ReactNode } from 'react'
import { useT } from '../lib/language'

const BUTTON = {
  primary: 'bg-accent text-page hover:brightness-110',
  quiet: 'border border-line bg-panel text-ink hover:bg-panel-strong',
  danger: 'bg-danger text-white hover:brightness-90',
}

export function buttonClass(look: keyof typeof BUTTON = 'primary') {
  return `inline-flex min-h-12 items-center justify-center rounded-full px-6 text-center font-bold transition duration-200 active:scale-97 disabled:pointer-events-none disabled:opacity-60 ${BUTTON[look]}`
}

export function Button({
  look,
  className = '',
  ...props
}: ComponentProps<'button'> & { look?: keyof typeof BUTTON }) {
  return <button className={`${buttonClass(look)} ${className}`} {...props} />
}

const INPUT = 'mt-1 min-h-12 w-full rounded-2xl border-2 border-panel-strong bg-field px-4 transition-colors hover:border-gap focus:border-accent'

function Label({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="font-semibold">{label}</span>
      {hint && <span className="block text-sm text-muted">{hint}</span>}
      {children}
    </label>
  )
}

export function Field({ label, hint, className = '', ...props }: ComponentProps<'input'> & { label: string; hint?: string }) {
  return (
    <Label label={label} hint={hint}>
      <input className={`${INPUT} ${className}`} {...props} />
    </Label>
  )
}

export function TextArea({ label, hint, ...props }: ComponentProps<'textarea'> & { label: string; hint?: string }) {
  return (
    <Label label={label} hint={hint}>
      <textarea className={`${INPUT} py-3`} rows={4} {...props} />
    </Label>
  )
}

export function Select({ label, hint, children, ...props }: ComponentProps<'select'> & { label: string; hint?: string }) {
  return (
    <Label label={label} hint={hint}>
      <select className={INPUT} {...props}>{children}</select>
    </Label>
  )
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl bg-alert-soft px-4 py-3 text-alert">
      {children}
    </p>
  )
}

/** A button that asks once more, in place, before doing something hard to undo. */
export function ConfirmButton({
  label,
  question,
  confirmLabel,
  onConfirm,
}: {
  label: string
  question: string
  confirmLabel: string
  onConfirm: () => Promise<void>
}) {
  const t = useT()
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)

  if (!asking) {
    return (
      <button
        className="min-h-12 px-2 font-semibold text-alert underline-offset-4 hover:underline"
        onClick={() => setAsking(true)}
      >
        {label}
      </button>
    )
  }
  return (
    <div role="group" aria-label={question} className="w-full rounded-xl bg-alert-soft p-4">
      <p>{question}</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <Button
          look="danger"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            await onConfirm()
            setBusy(false)
            setAsking(false)
          }}
        >
          {confirmLabel}
        </Button>
        <Button look="quiet" autoFocus disabled={busy} onClick={() => setAsking(false)}>
          {t('cancel')}
        </Button>
      </div>
    </div>
  )
}
