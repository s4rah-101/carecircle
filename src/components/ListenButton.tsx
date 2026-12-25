import { useEffect, useState } from 'react'
import { LANGUAGES, type Language } from '../lib/language'
import { Icon } from './Icon'

const synth = window.speechSynthesis as SpeechSynthesis | undefined

/** Reads the summary aloud, if this device has a voice for the language. */
export function ListenButton({ lines, language }: { lines: string[]; language: Language }) {
  const [voices, setVoices] = useState(() => synth?.getVoices() ?? [])
  const [speaking, setSpeaking] = useState(false)

  useEffect(() => {
    // Voices often arrive a moment after the page.
    const update = () => setVoices(synth?.getVoices() ?? [])
    synth?.addEventListener('voiceschanged', update)
    return () => {
      synth?.removeEventListener('voiceschanged', update)
      synth?.cancel()
    }
  }, [])

  const { speech, name } = LANGUAGES[language]
  const matching = voices.filter((voice) => voice.lang.replace('_', '-').startsWith(language))
  const voice = matching.find((voice) => voice.lang.replace('_', '-') === speech) ?? matching[0]
  if (!voice) return <p className="text-sm text-muted">This browser has no {name} voice to read aloud.</p>

  function play() {
    synth!.cancel()
    if (speaking) return setSpeaking(false)
    lines.forEach((line, i) => {
      const words = new SpeechSynthesisUtterance(line)
      words.voice = voice
      words.lang = voice.lang
      words.rate = 0.92
      if (i === lines.length - 1) words.onend = () => setSpeaking(false)
      words.onerror = () => setSpeaking(false)
      synth!.speak(words)
    })
    setSpeaking(true)
  }

  return (
    <button type="button" aria-pressed={speaking} onClick={play} className="inline-flex min-h-12 items-center gap-2 rounded-full border border-line bg-panel px-5 font-semibold transition hover:bg-panel-strong active:scale-95">
      <Icon name="listen" className={`size-6 ${speaking ? 'animate-listen text-accent' : 'text-accent'}`} />
      {speaking ? 'Stop' : 'Listen'}
    </button>
  )
}
