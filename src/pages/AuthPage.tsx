import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { LanguageWall } from '../components/LanguagePicker'
import { Logo } from '../components/Logo'
import { Ring } from '../components/Ring'
import { Button, ErrorNote, Field } from '../components/ui'
import { useT, type Key } from '../lib/language'
import { supabase } from '../lib/supabase'

const MESSAGES: Record<string, Key> = {
  invalid_credentials: 'wrongPassword',
  email_not_confirmed: 'confirmEmail',
  user_already_exists: 'accountExists',
  weak_password: 'weakPassword',
  over_email_send_rate_limit: 'tooMany',
  over_request_rate_limit: 'tooMany',
}

// A family's colours, for the circle beside the form.
const FAMILY = [['marigold', 'heart'], ['rose', 'journal'], ['leaf', 'book'], ['sky', 'visits']] as const

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const t = useT()
  const isSignup = mode === 'signup'
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sentTo, setSentTo] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email')).trim()
    const password = String(form.get('password'))
    setBusy(true)
    setError('')

    const { data, error } = isSignup
      ? await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: String(form.get('name')).trim() },
            emailRedirectTo: window.location.origin + import.meta.env.BASE_URL,
          },
        })
      : await supabase.auth.signInWithPassword({ email, password })

    setBusy(false)
    if (error) {
      setError(MESSAGES[error.code ?? ''] ? t(MESSAGES[error.code!]) : error.name === 'AuthRetryableFetchError' ? t('cantReach') : error.message)
    } else if (!data.session) {
      setSentTo(email)
    }
    // With a session, AuthProvider updates and the router moves on to Home.
  }

  return (
    <main className="mx-auto grid min-h-dvh max-w-5xl content-start items-center grid-cols-[minmax(0,1fr)] gap-x-16 gap-y-6 p-4 sm:p-6 md:grid-cols-[minmax(0,1fr)_26rem] md:content-center">
      <div className="md:col-span-2"><Logo /></div>
      <div className="relative mx-auto w-[min(62vw,28rem)] md:w-full md:max-w-md">
        <Ring whole arcs={FAMILY.map(([name, icon]) => ({ key: name, colour: `var(--color-${name})`, mark: { icon, colour: `var(--color-${name})`, solid: true } }))} className="whole" />
        <p className="absolute inset-[16%] grid place-content-center text-center font-display text-xl leading-tight font-bold md:text-4xl"><span>{t('tagline1')}</span> <span>{t('tagline2')}</span></p>
      </div>
      <div className="md:order-last md:col-span-2"><LanguageWall /></div>
      <div className="card animate-rise rounded-[2rem] p-5 sm:p-8">
      {sentTo ? (
        <div role="status">
          <h1 className="font-display text-[1.7rem] leading-tight sm:text-4xl font-bold">{t('checkEmail')}</h1>
          <p className="mt-2 text-lg">{t('checkEmailText', { email: sentTo })}</p>
        </div>
      ) : (
        <>
          <h1 className="font-display text-[1.7rem] leading-tight sm:text-4xl font-bold">{t(isSignup ? 'createAccountTitle' : 'welcome')}</h1>
          <p className="mt-2 text-lg text-muted">
            {t(isSignup ? 'createAccountText' : 'welcomeText')}
          </p>
          <form onSubmit={submit} className="mt-6 space-y-5">
            {isSignup && (
              <Field label={t('yourName')} hint={t('yourNameHint')} name="name" autoComplete="name" required maxLength={80} pattern=".*\S.*" />
            )}
            <Field label={t('email')} name="email" type="email" autoComplete="email" required />
            <Field
              label={t('password')}
              hint={isSignup ? t('passwordHint') : undefined}
              name="password"
              type="password"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              minLength={isSignup ? 8 : undefined}
              required
            />
            {error && <ErrorNote>{error}</ErrorNote>}
            <Button disabled={busy} className="w-full">
              {t(isSignup ? (busy ? 'creatingAccount' : 'createAccount') : busy ? 'loggingIn' : 'logIn')}
            </Button>
          </form>
          <p className="mt-6">
            {t(isSignup ? 'haveAccount' : 'newHere')}
            {' '}<Link to={isSignup ? '/login' : '/signup'} className="font-semibold text-accent underline underline-offset-4">
              {t(isSignup ? 'logIn' : 'createAccount')}
            </Link>
          </p>
        </>
      )}
      </div>
    </main>
  )
}
