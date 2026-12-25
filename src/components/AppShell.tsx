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
  const { pathname } = useLocation()
  return (
    <div className="mx-auto min-h-dvh max-w-5xl pb-24 sm:pb-8">
      <header className="relative z-10 flex items-center justify-between gap-3 px-4 py-2">
        <Logo />
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-solid pb-[env(safe-area-inset-bottom)] sm:static sm:border-0 sm:bg-transparent"
        >
          <ul className="grid grid-cols-5 sm:flex sm:gap-1">
            {TABS.map((tab) => (
              <li key={tab.to}>
                <NavLink
                  to={tab.to}
                  className={({ isActive }) =>
                    `flex min-h-16 flex-col items-center justify-center gap-1 text-sm transition-colors sm:min-h-12 sm:px-4 sm:text-base ${
                      isActive ? 'font-semibold text-ink' : 'text-muted hover:text-ink'
                    }`
                  }
                >
                  <Icon name={tab.icon} className="size-6 sm:hidden" />
                  {tab.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <button
          className="min-h-12 px-2 text-muted underline-offset-4 hover:underline"
          // Local scope: logging out on one phone should not log out the others.
          onClick={() => supabase.auth.signOut({ scope: 'local' })}
        >
          Log out
        </button>
      </header>
      <main key={pathname} className={`animate-fade mx-auto px-4 py-6 ${pathname === '/' ? '' : 'max-w-2xl'}`}>
        <Outlet />
      </main>
    </div>
  )
}
