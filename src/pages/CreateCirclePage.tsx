import { useNavigate } from 'react-router'
import { ProfileForm } from '../components/ProfileForm'
import { useCircle } from '../lib/circle'
import { friendlyError } from '../lib/errors'
import { useT } from '../lib/language'
import { supabase } from '../lib/supabase'

export function CreateCirclePage() {
  const t = useT()
  const { reload } = useCircle()
  const navigate = useNavigate()

  return (
    <>
      <h1 className="font-display text-4xl font-bold">{t('whoFor')}</h1>
      <p className="mt-2 mb-6 text-lg text-muted">{t('whoForText')}</p>
      <ProfileForm
        submitLabel={t('startCircle')}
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
