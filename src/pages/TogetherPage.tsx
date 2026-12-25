import { useCallback } from 'react'
import { Link } from 'react-router'
import { DateLeaf } from '../components/Banner'
import { Ring } from '../components/Ring'
import { StoryPrompt } from '../components/StoryPrompt'
import { buttonClass, ErrorNote } from '../components/ui'
import { useCircle } from '../lib/circle'
import { loadDashboard } from '../lib/dashboard'
import { dateParts, formatWhen, greeting } from '../lib/dates'
import { useT } from '../lib/language'
import { loadStories } from '../lib/stories'
import type { Membership } from '../lib/types'
import { useRecords } from '../lib/useRecords'

/**
 * One calm, large screen to hold up to the person being cared for. There is nothing to learn: they see who
 * is around them, and can talk about the day's question while someone notes the answer. Journal notes are
 * left out, because they were written for the family.
 */
export function TogetherPage({ current }: { current: Membership }) {
  const t = useT()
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
      <Link to="/" className={`${buttonClass('quiet')} self-end text-lg`}>{t('close')}</Link>
      <div className="relative w-[min(84vw,56svh,30rem)] shrink-0">
        <Ring whole arcs={members.map((m) => ({ key: m.user_id, colour: colourOf(m.user_id), mark: { letter: m.full_name.charAt(0).toUpperCase(), colour: colourOf(m.user_id), solid: true } }))} className="whole" />
        <h1 className="absolute inset-[14%] flex flex-col items-center justify-center font-display text-6xl leading-none font-bold wrap-anywhere sm:text-7xl"><span className="text-2xl font-medium text-muted sm:text-3xl">{greeting()}</span> {circle.elder_name}</h1>
      </div>
      <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
        {members.map((m) => (
          <li key={m.user_id} className="flex items-center gap-3"><span aria-hidden="true" className="size-4 rounded-full" style={{ background: colourOf(m.user_id) }} />{first(m.full_name)}</li>
        ))}
      </ul>
      {failed && <ErrorNote>{t('loadFailed')}</ErrorNote>}
      {data && (
        <>
          <p className="font-display text-3xl leading-tight font-bold sm:text-4xl">{t(data.count > 1 ? 'didMany' : data.count ? 'didOne' : 'hereWithYou', { n: data.count })}</p>
          {data.visit && (
            <div className="flex w-full items-center gap-5 rounded-[2rem] bg-sky p-5 text-left text-page">
              <DateLeaf parts={dateParts(data.visit.starts_at)} className="bg-page text-sky" />
              <p className="min-w-0 leading-snug wrap-break-word">
                <span className="font-display block text-3xl leading-tight font-bold sm:text-4xl">{data.visit.title}</span>
                {formatWhen(data.visit.starts_at)}
                {companion && <span className="block font-semibold">{t('goingWithYou', { name: first(companion.full_name) })}</span>}
              </p>
            </div>
          )}
          <div className="w-full"><StoryPrompt circle={circle} stories={data.stories} onSaved={reload} /></div>
        </>
      )}
    </main>
  )
}
