import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Button, ErrorNote, Field } from '../components/ui'
import { useCircle } from '../lib/circle'
import { friendlyError } from '../lib/errors'
import { supabase } from '../lib/supabase'

const CHOICES = [
  { value: 'family', label: 'Family', text: 'A relative or close friend' },
  { value: 'caregiver', label: 'Caregiver', text: 'Someone who visits to help with care' },
]

export function JoinCirclePage() {
  const { reload } = useCircle()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    const { data, error } = await supabase.rpc('join_circle', {
      join_code: form.get('code'),
      member_role: form.get('role'),
    })
    if (error) {
      setError(friendlyError(error))
      setBusy(false)
      return
    }
    await reload(data as string)
    navigate('/circle', { replace: true })
  }

  return (
    <>
      <h1 className="text-3xl font-semibold">Join a care circle</h1>
      <p className="mt-2 mb-6 text-lg text-muted">Ask whoever started the circle for its code.</p>
      <form onSubmit={submit} className="space-y-6">
        <Field label="Circle code" hint="8 letters and numbers" name="code" required maxLength={12} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCD-2345" className="text-xl tracking-widest uppercase" />
        <fieldset>
          <legend className="font-semibold">You are…</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {CHOICES.map((choice) => (
              <label key={choice.value} className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-field p-4 has-checked:border-accent has-checked:bg-panel-strong">
                <input type="radio" name="role" value={choice.value} required className="mt-1 size-5 accent-accent" />
                <span>
                  <span className="block font-semibold">{choice.label}</span>
                  <span className="block text-sm text-muted">{choice.text}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {error && <ErrorNote>{error}</ErrorNote>}
        <Button disabled={busy}>{busy ? 'Joining…' : 'Join circle'}</Button>
      </form>
    </>
  )
}
