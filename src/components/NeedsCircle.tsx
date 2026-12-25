import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useCircle } from '../lib/circle'
import type { Membership } from '../lib/types'
import { Ring } from './Ring'
import { buttonClass, ErrorNote } from './ui'

/** Shows its content once a circle is loaded; otherwise loading, error or "get started". */
export function NeedsCircle({ children }: { children: (current: Membership) => ReactNode }) {
  const { status, current } = useCircle()

  if (status === 'loading') {
    return <p role="status" className="text-muted">Loading your care circle…</p>
  }
  if (status === 'error') {
    return <ErrorNote>We couldn’t load your care circle. Check your connection and refresh the page.</ErrorNote>
  }
  if (!current) {
    return (
      <section className="animate-rise pt-8 text-center">
        <Ring arcs={[1, 2, 3].map((n) => ({ key: String(n), colour: null }))} className="mx-auto mb-6 w-40" />
        <h1 className="text-3xl font-semibold">Start with a care circle</h1>
        <p className="mt-2 text-lg text-muted">It’s the shared space for everyone looking after one person.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/circle/new" className={buttonClass()}>Start a circle</Link>
          <Link to="/circle/join" className={buttonClass('quiet')}>Join a circle</Link>
        </div>
      </section>
    )
  }
  return children(current)
}
