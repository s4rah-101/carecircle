import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useCircle } from '../lib/circle'
import type { Membership } from '../lib/types'
import { Ring } from './Ring'
import { buttonClass, ErrorNote } from './ui'
import { useT } from '../lib/language'

/** Shows its content once a circle is loaded; otherwise loading, error or "get started". */
export function NeedsCircle({ children }: { children: (current: Membership) => ReactNode }) {
  const t = useT()
  const { status, current } = useCircle()

  if (status === 'loading') {
    return <p role="status" className="text-muted">{t('loading')}</p>
  }
  if (status === 'error') {
    return <ErrorNote>{t('loadFailed')}</ErrorNote>
  }
  if (!current) {
    return (
      <section className="animate-rise pt-8 text-center">
        <Ring arcs={[1, 2, 3].map((n) => ({ key: String(n), colour: null }))} className="mx-auto mb-6 w-40" />
        <h1 className="font-display text-4xl font-bold">{t('startTitle')}</h1>
        <p className="mt-2 text-lg text-muted">{t('startText')}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/circle/new" className={buttonClass()}>{t('startCircle')}</Link>
          <Link to="/circle/join" className={buttonClass('quiet')}>{t('joinCircle')}</Link>
        </div>
      </section>
    )
  }
  return children(current)
}
