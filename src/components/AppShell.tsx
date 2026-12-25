import type { CSSProperties } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { chooseLanguage, useLanguage, useT } from '../lib/language'
import { supabase } from '../lib/supabase'
import { Icon } from './Icon'
import { LanguagePicker } from './LanguagePicker'
import { Logo } from './Logo'

const TABS = [
  { to: '/', label: 'home', icon: 'home' },
  { to: '/tasks', label: 'tasks', icon: 'tasks' },
  { to: '/appointments', label: 'visits', icon: 'visits' },
  { to: '/journal', label: 'journal', icon: 'journal' },
  { to: '/circle', label: 'circle', icon: 'circle' },
] as const

// Every part of the app has a colour of its own, so people know where they are without reading.
const COLOUR: Record<string, string> = {
  '/tasks': 'var(--color-marigold)', '/appointments': 'var(--color-sky)', '/journal': 'var(--color-rose)',
  '/circle': 'var(--color-leaf)', '/stories': 'var(--color-leaf)',
}

export function AppShell() {
  const { pathname } = useLocation()
  const t = useT()
  const language = useLanguage()
  return (
    <div style={{ '--color-accent': COLOUR[pathname] ?? 'var(--color-marigold)' } as CSSProperties} className="mx-auto min-h-dvh max-w-6xl pb-24 lg:pb-8">
      <header className="relative z-10 flex items-center justify-between gap-3 px-4 py-3">
        <Logo short />
        <nav
          aria-label={t('main')}
          className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-solid pb-[env(safe-area-inset-bottom)] lg:static lg:border-0 lg:whitespace-nowrap lg:bg-transparent"
        >
          <ul className="grid grid-cols-5 lg:flex lg:gap-1">
            {TABS.map((tab) => (
              <li key={tab.to}>
                <NavLink
                  to={tab.to}
                  className={({ isActive }) =>
                    `flex min-h-16 flex-col items-center justify-center gap-1 text-sm transition-colors [&:lang(ml)]:text-xs lg:min-h-12 lg:rounded-full lg:px-2.5 xl:px-5 lg:[&:lang(ml)]:text-base lg:text-base ${
                      isActive ? 'font-semibold text-accent lg:bg-accent lg:text-page' : 'text-muted hover:text-ink'
                    }`
                  }
                >
                  <Icon name={tab.icon} className="size-6 lg:hidden" />
                  {t(tab.label)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-1 sm:gap-3">
        <LanguagePicker label={t('language')} value={language} onChange={chooseLanguage} />
        <button
          className="min-h-12 px-2 whitespace-nowrap text-muted underline-offset-4 hover:underline"
          // Local scope: logging out on one phone should not log out the others.
          onClick={() => supabase.auth.signOut({ scope: 'local' })}
        >
          {t('logOut')}
        </button>
        </div>
      </header>
      <main key={pathname} className={`animate-fade mx-auto px-4 py-6 ${pathname === '/' ? '' : 'max-w-3xl'}`}>
        <Outlet />
      </main>
    </div>
  )
}
