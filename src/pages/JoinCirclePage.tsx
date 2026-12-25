import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Button, ErrorNote, Field } from '../components/ui'
import { useCircle } from '../lib/circle'
import { friendlyError } from '../lib/errors'
import { useT } from '../lib/language'
import { supabase } from '../lib/supabase'

const CHOICES = [
  { value: 'family', text: 'familyText' },
  { value: 'caregiver', text: 'caregiverText' },
] as const

export function JoinCirclePage() {
  const t = useT()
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
      <h1 className="font-display text-4xl font-bold">{t('joinCircle')}</h1>
      <p className="mt-2 mb-6 text-lg text-muted">{t('joinText')}</p>
      <form onSubmit={submit} className="space-y-6">
        <Field label={t('code')} hint={t('codeHint')} name="code" required maxLength={12} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCD-2345" className="text-xl tracking-widest uppercase" />
        <fieldset>
          <legend className="font-semibold">{t('youAre')}</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {CHOICES.map((choice) => (
              <label key={choice.value} className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-field p-4 has-checked:border-accent has-checked:bg-panel-strong">
                <input type="radio" name="role" value={choice.value} required className="mt-1 size-5 accent-accent" />
                <span>
                  <span className="block font-semibold">{t(choice.value)}</span>
                  <span className="block text-sm text-muted">{t(choice.text)}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {error && <ErrorNote>{error}</ErrorNote>}
        <Button disabled={busy}>{t(busy ? 'joining' : 'joinCircle')}</Button>
      </form>
    </>
  )
}
