import { useCallback } from 'react'
import { Link } from 'react-router'
import { Ring } from '../components/Ring'
import { StoryPrompt } from '../components/StoryPrompt'
import { buttonClass, ErrorNote } from '../components/ui'
import { useCircle } from '../lib/circle'
import { loadDashboard } from '../lib/dashboard'
import { formatDay, formatTime } from '../lib/dates'
import { loadStories } from '../lib/stories'
import type { Membership } from '../lib/types'
import { useRecords } from '../lib/useRecords'

/**
 * One calm, large screen to hold up to the person being cared for. There is nothing to learn: they see who
 * is around them, and can talk about the day's question while someone notes the answer. Journal notes are
 * left out, because they were written for the family.
 */
export function TogetherPage({ current }: { current: Membership }) {
  const { members, colourOf } = useCircle()
  const { circle } = current
  const load = useCallback(async () => {
    const [week, stories] = await Promise.all([loadDashboard(circle.id), loadStories(circle.id)])
    return { count: week.done.length + week.updates.length, visit: week.visits[0], stories }
  }, [circle.id])
  const { data, failed, reload } = useRecords(load)
  const first = (name: string) => name.split(' ')[0]
  const companion = members.find((m) => m.user_id === data?.visit?.companion_id)

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col items-center gap-8 px-6 py-6 text-center text-2xl sm:text-3xl">
      <Link to="/" className={`${buttonClass('quiet')} self-end text-lg`}>Close</Link>
      <div className="relative w-[min(84vw,56svh,30rem)] shrink-0">
        <Ring whole arcs={members.map((m) => ({ key: m.user_id, colour: colourOf(m.user_id) }))} className="whole" />
        <h1 className="absolute inset-[14%] flex flex-col items-center justify-center text-5xl font-semibold wrap-anywhere sm:text-6xl"><span className="text-3xl font-normal text-muted">Hello,</span> {circle.elder_name}</h1>
      </div>
      <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
        {members.map((m) => (
          <li key={m.user_id} className="flex items-center gap-3"><span aria-hidden="true" className="size-4 rounded-full" style={{ background: colourOf(m.user_id) }} />{first(m.full_name)}</li>
        ))}
      </ul>
      {failed && <ErrorNote>We couldn’t load this just now. Check your connection and try again.</ErrorNote>}
      {data && (
        <>
          <p>{data.count > 0 ? `Your family did ${data.count} caring ${data.count === 1 ? 'thing' : 'things'} for you this week.` : 'Your family is here with you.'}</p>
          {data.visit && (
            <p>
              <span className="block font-semibold">{data.visit.title}</span>
              {formatDay(data.visit.starts_at)} at {formatTime(data.visit.starts_at)}
              {companion && <span className="block text-muted">{first(companion.full_name)} is going with you.</span>}
            </p>
          )}
          <div className="w-full"><StoryPrompt circle={circle} stories={data.stories} onSaved={reload} /></div>
        </>
      )}
    </main>
  )
}
