import { useState } from 'react'
import { Link } from 'react-router'
import { Avatar } from '../components/Avatar'
import { InviteCard } from '../components/InviteCard'
import { ProfileForm } from '../components/ProfileForm'
import { Button, ConfirmButton, ErrorNote, Select } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useCircle } from '../lib/circle'
import { friendlyError } from '../lib/errors'
import { supabase } from '../lib/supabase'
import { ROLE_LABELS, type Membership } from '../lib/types'

export function CirclePage({ current }: { current: Membership }) {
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
        <h1 className="mb-6 text-3xl font-semibold">Edit care profile</h1>
        <ProfileForm
          initial={circle}
          submitLabel="Save changes"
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

  const details = [circle.city, circle.birth_year && `Born ${circle.birth_year}`].filter(Boolean).join(', ')

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-semibold">{circle.elder_name}’s circle</h1>
        {details && <p className="mt-1 text-lg text-muted">{details}</p>}
        {circle.notes && <p className="mt-4 whitespace-pre-line">{circle.notes}</p>}
        {isCoordinator && (
          <Button look="quiet" className="mt-4" onClick={() => setEditing(true)}>
            Edit care profile
          </Button>
        )}
      </section>

      {isCoordinator && <InviteCard key={`${circle.id}:${members.length}`} circleId={circle.id} />}

      <section>
        <h2 className="text-xl font-semibold">People in this circle</h2>
        {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}
        <ul className="card mt-3 divide-y divide-line rounded-2xl px-5">
          {members.map((member) => {
            const isMe = member.user_id === userId
            return (
              <li key={member.user_id} className="flex min-h-18 flex-wrap items-center justify-between gap-x-4 py-3">
                <Avatar id={member.user_id} name={member.full_name} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {member.full_name}
                    {isMe && ' (you)'}
                  </p>
                  <p className="text-muted">{ROLE_LABELS[member.role]}</p>
                </div>
                {member.role !== 'coordinator' && (isMe || isCoordinator) && (
                  <ConfirmButton
                    label={isMe ? 'Leave' : 'Remove'}
                    question={
                      isMe
                        ? 'Leave this circle? You’ll stop seeing its updates.'
                        : `Remove ${member.full_name}? They’ll lose access, and their tasks will become unassigned. The circle’s code will change too.`
                    }
                    confirmLabel={isMe ? 'Leave circle' : 'Remove'}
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
          <Select label="Circle to show" value={circle.id} onChange={(event) => void reload(event.target.value)}>
            {memberships.map((m) => <option key={m.circle.id} value={m.circle.id}>{m.circle.elder_name}’s circle</option>)}
          </Select>
        )}
        <p className="flex flex-wrap gap-x-6 gap-y-2">
          <Link to="/circle/new" className="font-semibold underline underline-offset-4">Start another circle</Link>
          <Link to="/circle/join" className="font-semibold underline underline-offset-4">Join another circle</Link>
        </p>
      </section>
    </div>
  )
}
