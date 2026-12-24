import { Link } from 'react-router'
import { CaregiverHome } from '../components/CaregiverHome'
import { FamilyHome } from '../components/FamilyHome'
import { useAuth } from '../lib/auth'
import { useCircle } from '../lib/circle'
import type { Membership } from '../lib/types'

export function HomePage({ current }: { current: Membership }) {
  const { user } = useAuth()
  const { memberships, reload } = useCircle()
  const firstName = String(user?.user_metadata.full_name ?? '').trim().split(' ')[0]
  const Home = current.role === 'caregiver' ? CaregiverHome : FamilyHome

  return (
    <div className="on-photo space-y-6">
      <Home key={current.circle.id} current={current} firstName={firstName} />
      {memberships.length > 1 && (
        <label className="block">
          <span className="font-semibold">Showing</span>
          <select
            className="mt-1 min-h-12 w-full rounded-xl border border-line bg-field px-4"
            value={current.circle.id}
            onChange={(event) => void reload(event.target.value)}
          >
            {memberships.map(({ circle }) => (
              <option key={circle.id} value={circle.id}>{circle.elder_name}’s circle</option>
            ))}
          </select>
        </label>
      )}
      <p className="flex flex-wrap gap-x-6 gap-y-2 text-accent">
        <Link to="/circle/new" className="font-semibold underline underline-offset-4">Start another circle</Link>
        <Link to="/circle/join" className="font-semibold underline underline-offset-4">Join another circle</Link>
      </p>
    </div>
  )
}
