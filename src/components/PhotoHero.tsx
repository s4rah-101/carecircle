import type { ReactNode } from 'react'
import { FamilyPhoto } from './FamilyPhoto'

/** The greeting on Home, placed low enough to keep the faces in the photo visible. */
export function PhotoHero({ small = false, children }: { small?: boolean; children: ReactNode }) {
  return (
    <>
      <FamilyPhoto />
      <section className={`flex flex-col justify-end wrap-break-word text-shadow-md text-shadow-page/80 ${small ? 'min-h-56' : 'min-h-64 sm:min-h-72'}`}>
        {children}
        <svg viewBox="0 0 320 32" className="mt-3 w-full max-w-xs text-accent" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 18h104l7-7 8 7h10l5 6 10-21 10 27 7-12h12l9-6 9 6h125" />
        </svg>
      </section>
    </>
  )
}
