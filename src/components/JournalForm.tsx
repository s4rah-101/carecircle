import { useRef, useState, type FormEvent } from 'react'
import { friendlyError } from '../lib/errors'
import { supabase } from '../lib/supabase'
import { CATEGORIES, type CareCircle } from '../lib/types'
import { SpeakButton } from './SpeakButton'
import { Button, ErrorNote, Select, TextArea } from './ui'

export function JournalForm({ circle, onSaved }: { circle: CareCircle; onSaved?: () => Promise<void> }) {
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
    <form ref={formRef} onSubmit={add} onInput={() => setSaved(false)} className="card space-y-4 rounded-2xl p-5">
      <TextArea ref={bodyRef} label={`How is ${circle.elder_name} today?`} hint="Write what you saw or did. Everyone in the circle can read it." name="body" required maxLength={4000} rows={3} />
      <SpeakButton target={bodyRef} />
      <Select label="About" name="category" defaultValue="general">
        {Object.entries(CATEGORIES).map(([value, label]) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </Select>
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button disabled={busy}>{busy ? 'Saving…' : 'Add update'}</Button>
        <p role="status" className="font-semibold text-accent">{saved && 'Saved. The family can see it now.'}</p>
      </div>
    </form>
  )
}
