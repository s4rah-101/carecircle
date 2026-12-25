import { useState, type FormEvent } from 'react'
import type { CareCircle } from '../lib/types'
import { Button, ErrorNote, Field, TextArea } from './ui'
import { useT } from '../lib/language'

export type ProfileValues = Omit<CareCircle, 'id'>

/** Used to create a care profile and to edit one. onSave returns an error message, if any. */
export function ProfileForm({
  initial,
  submitLabel,
  onSave,
  onCancel,
}: {
  initial?: ProfileValues
  submitLabel: string
  onSave: (values: ProfileValues) => Promise<string | undefined>
  onCancel?: () => void
}) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const text = (name: string) => String(form.get(name)).trim() || null
    const year = text('birth_year')
    setBusy(true)
    setError('')
    const problem = await onSave({
      elder_name: text('elder_name') ?? '',
      birth_year: year ? Number(year) : null,
      city: text('city'),
      notes: text('notes'),
    })
    setBusy(false)
    if (problem) setError(problem)
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <Field label={t('theirName')} hint={t('theirNameHint')} name="elder_name" defaultValue={initial?.elder_name} required maxLength={80} pattern=".*\S.*" autoComplete="off" />
      <Field label={t('city')} name="city" defaultValue={initial?.city ?? ''} maxLength={80} autoComplete="off" />
      <Field label={t('birthYear')} name="birth_year" type="number" inputMode="numeric" min={1900} max={new Date().getFullYear()} defaultValue={initial?.birth_year ?? ''} />
      <TextArea label={t('goodToKnow')} hint={t('goodToKnowHint')} placeholder={t('goodToKnowExample')} name="notes" defaultValue={initial?.notes ?? ''} maxLength={2000} />
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex flex-wrap gap-3">
        <Button disabled={busy}>{busy ? t('saving') : submitLabel}</Button>
        {onCancel && (
          <Button type="button" look="quiet" disabled={busy} onClick={onCancel}>
            {t('cancel')}
          </Button>
        )}
      </div>
    </form>
  )
}
