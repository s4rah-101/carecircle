import { useCallback, useState } from 'react'
import { Banner } from '../components/Banner'
import { StoryPrompt } from '../components/StoryPrompt'
import { ConfirmButton, ErrorNote } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useCircle } from '../lib/circle'
import { formatDayInline } from '../lib/dates'
import { friendlyError } from '../lib/errors'
import { useT } from '../lib/language'
import { loadStories, sayQuestion } from '../lib/stories'
import { supabase } from '../lib/supabase'
import type { Membership } from '../lib/types'
import { useRecords } from '../lib/useRecords'

export function StoriesPage({ current }: { current: Membership }) {
  const t = useT()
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
      <Banner icon="book" title={t('bookOf', { name: circle.elder_name })} text={t('bookText', { name: circle.elder_name })} />
      {error && <ErrorNote>{error}</ErrorNote>}
      {failed && <ErrorNote>{t('loadFailed')}</ErrorNote>}
      {!data ? (
        !failed && <p role="status" className="text-muted">{t('loading')}</p>
      ) : (
        <>
          <StoryPrompt circle={circle} stories={data} onSaved={reload} />
          <ul className="animate-rise mt-8 space-y-4">
            {data.map((story) => (
              <li key={story.id} className="card rounded-3xl p-6 wrap-break-word sm:p-8">
                <h2 className="font-semibold text-accent">{sayQuestion(story.question)}</h2>
                <p className="font-display mt-2 text-3xl leading-snug font-medium whitespace-pre-line">“{story.answer}”</p>
                <p className="mt-3 text-sm text-muted">{t('savedBy', { name: nameOf(story.author_id), day: formatDayInline(story.created_at) })}</p>
                {story.author_id === userId && (
                  <div className="mt-1 -ml-2">
                    <ConfirmButton label={t('remove')} question={t('cantUndo')} confirmLabel={t('remove')} onConfirm={() => remove(story.id)} />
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
