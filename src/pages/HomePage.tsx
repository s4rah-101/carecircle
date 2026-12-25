import { Home } from '../components/Home'
import { useAuth } from '../lib/auth'
import type { Membership } from '../lib/types'

export function HomePage({ current }: { current: Membership }) {
  const { user } = useAuth()
  const firstName = String(user?.user_metadata.full_name ?? '').trim().split(' ')[0]
  return <Home key={current.circle.id} current={current} firstName={firstName} />
}
