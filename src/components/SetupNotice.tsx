import { Logo } from './Logo'

export function SetupNotice() {
  return (
    <main className="mx-auto max-w-lg space-y-4 p-6 pt-16">
      <Logo />
      <h1 className="text-2xl font-semibold">Connect your Supabase project</h1>
      <p>
        Copy <code>.env.example</code> to <code>.env.local</code>, fill in the two values, then
        restart the app. The README lists every step.
      </p>
    </main>
  )
}
