import { useRef, useState, type FormEvent } from 'react'
import { friendlyError } from '../lib/errors'
import { questionFor, type Story } from '../lib/stories'
import { supabase } from '../lib/supabase'
import type { CareCircle } from '../lib/types'
import { SpeakButton } from './SpeakButton'
import { Button, ErrorNote, TextArea } from './ui'

/** One question to talk about together. Whoever is there writes or speaks the answer. */
export function StoryPrompt({ circle, stories, onSaved }: { circle: CareCircle; stories: Story[]; onSaved: () => Promise<void> }) {
  const [skip, setSkip] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const answer = useRef<HTMLTextAreaElement>(null)
  const question = questionFor(stories.map((story) => story.question), new Date(), skip)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const text = answer.current!.value.trim()
    if (!text) return
    setBusy(true)
    setError('')
    const { error } = await supabase.from('stories').insert({ circle_id: circle.id, question, answer: text })
    if (error) setError(friendlyError(error))
    else {
      form.reset()
      setSaved(true)
      await onSaved()
    }
    setBusy(false)
  }

  return (
    <form onSubmit={save} className="card space-y-4 rounded-3xl p-6 text-left text-lg">
      {saved ? (
        <div className="animate-rise space-y-4 text-center">
          <p role="status" className="text-2xl font-semibold text-marigold">Saved in the memory book.</p>
          <Button type="button" look="quiet" onClick={() => setSaved(false)}>Ask another question</Button>
        </div>
      ) : (
        <>
          <p className="font-semibold text-marigold">Today’s question for {circle.elder_name}</p>
          <p key={question} className="animate-rise text-3xl font-semibold">{question}</p>
          <TextArea ref={answer} label={`${circle.elder_name}’s answer`} hint="In their own words. Everyone in the circle can read it." required maxLength={4000} rows={3} />
          <SpeakButton target={answer} />
          {error && <ErrorNote>{error}</ErrorNote>}
          <div className="flex flex-wrap gap-3">
            <Button disabled={busy}>{busy ? 'Saving…' : 'Save to the memory book'}</Button>
            <Button type="button" look="quiet" disabled={busy} onClick={() => setSkip(skip + 1)}>A different question</Button>
          </div>
        </>
      )}
    </form>
  )
}
