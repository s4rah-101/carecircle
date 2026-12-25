import { useCallback, useState } from 'react'
import { StoryPrompt } from '../components/StoryPrompt'
import { ConfirmButton, ErrorNote } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useCircle } from '../lib/circle'
import { formatDay } from '../lib/dates'
import { friendlyError } from '../lib/errors'
import { loadStories } from '../lib/stories'
import { supabase } from '../lib/supabase'
import type { Membership } from '../lib/types'
import { useRecords } from '../lib/useRecords'

export function StoriesPage({ current }: { current: Membership }) {
  const userId = useAuth().user!.id
  const { nameOf } = useCircle()
  const [error, setError] = useState('')
  const { circle } = current
  const { data, failed, reload } = useRecords(useCallback(() => loadStories(circle.id), [circle.id]))

  async function remove(id: string) {
    setError('')
    const { error } = await supabase.from('stories').delete().eq('id', id)
    if (error) setError(friendlyError(error))
    await reload()
  }

  return (
    <>
      <h1 className="text-4xl font-semibold">{circle.elder_name}’s memory book</h1>
      <p className="mt-1 mb-6 text-lg text-muted">One question at a time, in {circle.elder_name}’s own words.</p>
      {error && <ErrorNote>{error}</ErrorNote>}
      {failed && <ErrorNote>We couldn’t load the memory book. Check your connection and refresh the page.</ErrorNote>}
      {!data ? (
        !failed && <p role="status" className="text-muted">Opening the book…</p>
      ) : (
        <>
          <StoryPrompt circle={circle} stories={data} onSaved={reload} />
          <ul className="animate-rise mt-6 divide-y divide-line">
            {data.map((story) => (
              <li key={story.id} className="py-7 wrap-break-word">
                <h2 className="text-muted">{story.question}</h2>
                <p className="mt-2 text-2xl leading-snug whitespace-pre-line">“{story.answer}”</p>
                <p className="mt-3 text-sm text-muted">Saved by {nameOf(story.author_id)}, {formatDay(story.created_at)}</p>
                {story.author_id === userId && (
                  <div className="mt-1 -ml-2">
                    <ConfirmButton label="Delete" question="Delete this story for everyone? This can’t be undone." confirmLabel="Delete" onConfirm={() => remove(story.id)} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
