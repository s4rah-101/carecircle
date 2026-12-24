import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useCircle } from '../lib/circle'
import type { Membership } from '../lib/types'
import { CareOrb } from './CareOrb'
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
      <section>
        <CareOrb className="mx-auto mb-4 w-52 sm:mx-0" />
        <h1 className="text-3xl font-bold">Start with a care circle</h1>
        <p className="mt-2 text-lg text-muted">It’s the shared space for everyone looking after one person.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/circle/new" className={buttonClass()}>Start a circle</Link>
          <Link to="/circle/join" className={buttonClass('quiet')}>Join a circle</Link>
        </div>
      </section>
    )
  }
  return children(current)
}
