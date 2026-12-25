import { useNavigate } from 'react-router'
import { ProfileForm } from '../components/ProfileForm'
import { useCircle } from '../lib/circle'
import { friendlyError } from '../lib/errors'
import { supabase } from '../lib/supabase'

export function CreateCirclePage() {
  const { reload } = useCircle()
  const navigate = useNavigate()

  return (
    <>
      <h1 className="text-3xl font-semibold">Who are you caring for?</h1>
      <p className="mt-2 mb-6 text-lg text-muted">You’ll get a code to invite family and caregivers next.</p>
      <ProfileForm
        submitLabel="Create care circle"
        onSave={async (values) => {
          const { data, error } = await supabase.rpc('create_circle', values)
          if (error) return friendlyError(error)
          await reload(data as string)
          navigate('/circle', { replace: true })
        }}
      />
    </>
  )
}
