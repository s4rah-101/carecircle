import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { FamilyPhoto } from '../components/FamilyPhoto'
import { Icon } from '../components/Icon'
import { Logo } from '../components/Logo'
import { Button, ErrorNote, Field } from '../components/ui'
import { supabase } from '../lib/supabase'

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'That email and password don’t match. Check them and try again.',
  email_not_confirmed: 'Confirm your email first, using the link we sent you.',
  user_already_exists: 'There is already an account with this email. Log in instead.',
  weak_password: 'Choose a longer or less common password.',
  over_email_send_rate_limit: 'Too many emails sent. Wait a while, then try again.',
  over_request_rate_limit: 'Too many attempts. Wait a few minutes, then try again.',
}

const POINTS = [
  { icon: 'visits', text: 'Doctor visits, and who is going along' },
  { icon: 'journal', text: 'Notes on how each day went' },
  { icon: 'pulse', text: 'A short summary for the whole family' },
] as const

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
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
            emailRedirectTo: window.location.origin,
          },
        })
      : await supabase.auth.signInWithPassword({ email, password })

    setBusy(false)
    if (error) {
      setError(
        MESSAGES[error.code ?? ''] ??
          (error.name === 'AuthRetryableFetchError'
            ? 'We couldn’t reach CareCircle. Check your connection and try again.'
            : error.message),
      )
    } else if (!data.session) {
      setSentTo(email)
    }
    // With a session, AuthProvider updates and the router moves on to Home.
  }

  return (
    <main className="on-photo mx-auto grid min-h-dvh max-w-5xl content-start gap-x-16 p-6 pb-12 md:grid-cols-2 md:items-center md:content-center">
      <FamilyPhoto left />
      <div className="text-shadow-md text-shadow-page/80">
        <Logo />
        <p className="mt-40 text-3xl font-bold md:mt-72 md:text-4xl"><span className="block">Care together.</span> <span className="block">Stay connected.</span></p>
        <p className="mt-2 hidden text-lg md:block">
          One shared place for everyone looking after your parent.
        </p>
        <ul className="mt-6 hidden space-y-3 text-lg md:block">
          {POINTS.map(({ icon, text }) => (
            <li key={icon} className="flex items-center gap-3"><Icon name={icon} className="size-7 shrink-0 text-accent" />{text}</li>
          ))}
        </ul>
      </div>
      <div className="mt-8 rounded-3xl border border-line bg-panel p-6 md:mt-0 md:p-8">
      {sentTo ? (
        <div role="status">
          <h1 className="text-3xl font-bold">Check your email</h1>
          <p className="mt-2 text-lg">Open the link we sent to {sentTo} to finish creating your account.</p>
        </div>
      ) : (
        <>
          <h1 className="text-3xl font-bold">{isSignup ? 'Create your account' : 'Welcome back'}</h1>
          <p className="mt-2 text-lg text-muted">
            {isSignup
              ? 'Then start a care circle, or join your family’s.'
              : 'Log in to see how things are at home.'}
          </p>
          <form onSubmit={submit} className="mt-6 space-y-5">
            {isSignup && (
              <Field label="Your name" hint="Your family will see this" name="name" autoComplete="name" required maxLength={80} pattern=".*\S.*" />
            )}
            <Field label="Email" name="email" type="email" autoComplete="email" required />
            <Field
              label="Password"
              hint={isSignup ? 'At least 8 characters' : undefined}
              name="password"
              type="password"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              minLength={isSignup ? 8 : undefined}
              required
            />
            {error && <ErrorNote>{error}</ErrorNote>}
            <Button disabled={busy} className="w-full">
              {isSignup ? (busy ? 'Creating account…' : 'Create account') : busy ? 'Logging in…' : 'Log in'}
            </Button>
          </form>
          <p className="mt-6">
            {isSignup ? 'Already have an account? ' : 'New to CareCircle? '}
            <Link to={isSignup ? '/login' : '/signup'} className="font-semibold text-accent underline underline-offset-4">
              {isSignup ? 'Log in' : 'Create an account'}
            </Link>
          </p>
        </>
      )}
      </div>
    </main>
  )
}
