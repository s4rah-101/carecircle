import { NavLink, Outlet, useLocation } from 'react-router'
import { supabase } from '../lib/supabase'
import { Icon } from './Icon'
import { Logo } from './Logo'

const TABS = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/tasks', label: 'Tasks', icon: 'tasks' },
  { to: '/appointments', label: 'Visits', icon: 'visits' },
  { to: '/journal', label: 'Journal', icon: 'journal' },
  { to: '/circle', label: 'Circle', icon: 'circle' },
] as const

export function AppShell() {
  // Home has side-by-side panels on a laptop. Lists and forms read better narrow.
  const isHome = useLocation().pathname === '/'
  return (
    <div className="mx-auto min-h-dvh max-w-5xl pb-24 sm:pb-8">
      <header className="flex items-center justify-between px-4 py-3">
        <Logo />
        <button
          className="min-h-12 px-2 font-semibold text-accent underline-offset-4 hover:underline"
          // Local scope: logging out on one phone should not log out the others.
          onClick={() => supabase.auth.signOut({ scope: 'local' })}
        >
          Log out
        </button>
      </header>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-solid pb-[env(safe-area-inset-bottom)] sm:static sm:mx-4 sm:rounded-2xl sm:border"
      >
        <ul className="grid grid-cols-5">
          {TABS.map((tab) => (
            <li key={tab.to}>
              <NavLink
                to={tab.to}
                className={({ isActive }) =>
                  `flex min-h-16 flex-col items-center justify-center gap-1 text-sm ${
                    isActive ? 'font-bold text-accent' : 'text-muted hover:text-ink'
                  }`
                }
              >
                <Icon name={tab.icon} />
                {tab.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <main className={`mx-auto px-4 py-6 ${isHome ? '' : 'max-w-3xl'}`}>
        <Outlet />
      </main>
    </div>
  )
}
