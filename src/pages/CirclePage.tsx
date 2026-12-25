import { useState } from 'react'
import { Link } from 'react-router'
import { Avatar } from '../components/Avatar'
import { Banner } from '../components/Banner'
import { InviteCard } from '../components/InviteCard'
import { ProfileForm } from '../components/ProfileForm'
import { Button, ConfirmButton, ErrorNote, Select } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useCircle } from '../lib/circle'
import { friendlyError } from '../lib/errors'
import { useT } from '../lib/language'
import { supabase } from '../lib/supabase'
import type { Membership } from '../lib/types'

export function CirclePage({ current }: { current: Membership }) {
  const t = useT()
  const userId = useAuth().user!.id
  const { members, memberships, reload } = useCircle()
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const { circle, role } = current
  const isCoordinator = role === 'coordinator'

  async function remove(memberId: string) {
    setError('')
    const { error } = await supabase
      .from('circle_members')
      .delete()
      .eq('circle_id', circle.id)
      .eq('user_id', memberId)
    if (error) setError(friendlyError(error))
    else await reload()
  }

  if (editing) {
    return (
      <>
        <h1 className="font-display mb-6 text-4xl font-bold">{t('editProfile')}</h1>
        <ProfileForm
          initial={circle}
          submitLabel={t('saveChanges')}
          onCancel={() => setEditing(false)}
          onSave={async (values) => {
            const { error } = await supabase.from('care_circles').update(values).eq('id', circle.id)
            if (error) return friendlyError(error)
            await reload()
            setEditing(false)
          }}
        />
      </>
    )
  }

  const details = [circle.city, circle.birth_year && t('born', { year: circle.birth_year })].filter(Boolean).join(', ')

  return (
    <div className="space-y-8">
      <section>
        <Banner icon="circle" title={t('circleOf', { name: circle.elder_name })} text={details} />
        {circle.notes && <p className="text-xl leading-snug font-medium whitespace-pre-line">{circle.notes}</p>}
        {isCoordinator && (
          <Button look="quiet" className="mt-4" onClick={() => setEditing(true)}>
            {t('editProfile')}
          </Button>
        )}
      </section>

      {isCoordinator && <InviteCard key={`${circle.id}:${members.length}`} circleId={circle.id} />}

      <section>
        <h2 className="font-display text-2xl font-bold">{t('people')}</h2>
        {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {members.map((member) => {
            const isMe = member.user_id === userId
            return (
              <li key={member.user_id} className="card flex flex-wrap items-center gap-x-4 rounded-3xl p-4">
                <Avatar id={member.user_id} name={member.full_name} className="size-14 text-2xl" />
                <div className="min-w-0 grow basis-32">
                  <p className="font-display text-xl leading-tight font-bold">
                    {member.full_name}
                    {isMe && ` (${t('you')})`}
                  </p>
                  <p className="text-muted">{t(member.role)}</p>
                </div>
                {member.role !== 'coordinator' && (isMe || isCoordinator) && (
                  <ConfirmButton
                    label={t(isMe ? 'leave' : 'takeOut')}
                    question={
                      isMe
                        ? t('leaveAsk')
                        : t('takeOutAsk', { name: member.full_name })
                    }
                    confirmLabel={t(isMe ? 'leave' : 'takeOut')}
                    onConfirm={() => remove(member.user_id)}
                  />
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <section className="space-y-4">
        {memberships.length > 1 && (
          <Select label={t('whichCircle')} value={circle.id} onChange={(event) => void reload(event.target.value)}>
            {memberships.map((m) => <option key={m.circle.id} value={m.circle.id}>{t('circleOf', { name: m.circle.elder_name })}</option>)}
          </Select>
        )}
        <p className="flex flex-wrap gap-x-6 gap-y-2">
          <Link to="/circle/new" className="font-semibold underline underline-offset-4">{t('startAnother')}</Link>
          <Link to="/circle/join" className="font-semibold underline underline-offset-4">{t('joinAnother')}</Link>
        </p>
      </section>
    </div>
  )
}
