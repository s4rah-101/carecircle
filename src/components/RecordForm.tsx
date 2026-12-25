import { useState, type FormEvent, type ReactNode } from 'react'
import { useCircle } from '../lib/circle'
import { Button, ConfirmButton, ErrorNote, Select } from './ui'
import { useT } from '../lib/language'

/** Reads trimmed values from a form; empty becomes null. */
export type Read = (name: string) => string | null

/** The shell shared by the task and appointment forms. Callbacks return an error message, if any. */
export function RecordForm({
  submitLabel,
  onSave,
  onCancel,
  remove,
  children,
}: {
  submitLabel: string
  onSave: (read: Read) => Promise<string | undefined>
  onCancel: () => void
  remove?: { question: string; run: () => Promise<string | undefined> }
  children: ReactNode
}) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    const problem = await onSave((name) => String(form.get(name) ?? '').trim() || null)
    setBusy(false)
    if (problem) setError(problem)
  }

  return (
    <>
      <form onSubmit={submit} className="space-y-5">
        {children}
        {error && <ErrorNote>{error}</ErrorNote>}
        <div className="flex flex-wrap gap-3">
          <Button disabled={busy}>{busy ? t('saving') : submitLabel}</Button>
          <Button type="button" look="quiet" disabled={busy} onClick={onCancel}>
            {t('cancel')}
          </Button>
        </div>
      </form>
      {remove && (
        <div className="mt-6 border-t border-line pt-4">
          <ConfirmButton
            label={t('remove')}
            question={remove.question}
            confirmLabel={t('remove')}
            onConfirm={async () => setError((await remove.run()) ?? '')}
          />
        </div>
      )}
    </>
  )
}

export function PersonSelect({ label, name, value, nobody }: { label: string; name: string; value?: string | null; nobody: string }) {
  const { members } = useCircle()
  return (
    <Select label={label} name={name} defaultValue={value ?? ''}>
      <option value="">{nobody}</option>
      {members.map((member) => (
        <option key={member.user_id} value={member.user_id}>{member.full_name}</option>
      ))}
    </Select>
  )
}
