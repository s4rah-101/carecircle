import { useRef, useState, type FormEvent } from 'react'
import { friendlyError } from '../lib/errors'
import { supabase } from '../lib/supabase'
import { CATEGORIES, type CareCircle } from '../lib/types'
import { SpeakButton } from './SpeakButton'
import { Button, ErrorNote, TextArea } from './ui'
import { useT } from '../lib/language'

export function JournalForm({ circle, onSaved }: { circle: CareCircle; onSaved?: () => Promise<void> }) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const body = String(form.get('body')).trim()
    if (!body) return
    setBusy(true)
    setError('')
    setSaved(false)
    const { error } = await supabase
      .from('journal_entries')
      .insert({ circle_id: circle.id, category: form.get('category'), body })
    if (error) {
      // The text stays in the box so nothing has to be typed again.
      setError(friendlyError(error))
    } else {
      formRef.current?.reset()
      await onSaved?.()
      setSaved(true)
    }
    setBusy(false)
  }

  return (
    <form ref={formRef} onSubmit={add} onInput={() => setSaved(false)} className="card space-y-5 rounded-3xl p-5 sm:p-6">
      <TextArea ref={bodyRef} label={t('howIs', { name: circle.elder_name })} hint={t('howIsHint')} name="body" required maxLength={4000} rows={3} />
      <SpeakButton target={bodyRef} />
      <fieldset>
        <legend className="mb-2 font-semibold">{t('about')}</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((value) => (
            <label key={value} className="flex min-h-11 cursor-pointer items-center rounded-full bg-panel-strong px-4 font-semibold transition-colors duration-200 hover:brightness-125 has-checked:bg-accent has-checked:text-page has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
              <input type="radio" name="category" value={value} defaultChecked={value === 'general'} className="sr-only" />
              {t(value)}
            </label>
          ))}
        </div>
      </fieldset>
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button disabled={busy}>{t(busy ? 'saving' : 'addUpdate')}</Button>
        <p role="status" className="font-semibold text-accent">{saved && t('saved')}</p>
      </div>
    </form>
  )
}
