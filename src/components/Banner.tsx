import type { ReactNode } from 'react'
import { Icon } from './Icon'
import type { ICONS } from './icons'

/** Circles inside circles, cut off by the edge of whatever holds them: CareCircle's own pattern. */
export function Ripples({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={`ripples pointer-events-none absolute ${className}`} fill="none" stroke="currentColor" strokeWidth="13" aria-hidden="true">
      <circle cx="100" cy="100" r="26" /><circle cx="100" cy="100" r="58" /><circle cx="100" cy="100" r="90" />
    </svg>
  )
}

/** The top of every page, in that page's colour. */
export function Banner({ icon, title, text, children }: { icon: keyof typeof ICONS; title: string; text?: ReactNode; children?: ReactNode }) {
  return (
    <header className="group animate-rise relative mb-8 overflow-hidden rounded-[2rem] bg-accent p-6 text-page sm:p-8">
      <Ripples className="-right-12 -bottom-20 size-64 opacity-14" />
      <div className="relative flex flex-wrap items-center gap-x-5 gap-y-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-page text-accent sm:size-16"><Icon name={icon} className="size-7 sm:size-8" /></span>
        <div className="min-w-0 grow basis-48">
          <h1 className="font-display text-4xl leading-tight font-bold sm:text-5xl">{title}</h1>
          {text && <div className="text-lg leading-snug font-medium">{text}</div>}
        </div>
        {children}
      </div>
    </header>
  )
}

/** A leaf from a tear-off calendar. */
export function DateLeaf({ parts, className = '' }: { parts: { weekday: string; day: string; month: string }; className?: string }) {
  return (
    <span className={`flex min-w-18 shrink-0 flex-col items-center self-start rounded-2xl px-2.5 py-2 text-center leading-none ${className}`}>
      <span className="text-sm font-semibold">{parts.weekday}</span>
      <span className="font-display my-0.5 text-4xl leading-none font-bold">{parts.day}</span>
      <span className="text-sm font-semibold">{parts.month}</span>
    </span>
  )
}
