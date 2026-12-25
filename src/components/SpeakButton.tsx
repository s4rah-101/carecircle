import { useEffect, useRef, useState, type RefObject } from 'react'
import { LANGUAGES, useLanguage } from '../lib/language'
import { Icon } from './Icon'
import { LanguagePicker } from './LanguagePicker'

// Browsers' speech recognition isn't in TypeScript's own types yet.
type Recognition = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type Browser = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }

const PROBLEMS: Record<string, string> = {
  'not-allowed': 'The microphone is blocked. Allow it in your browser’s address bar, then try again.',
  'audio-capture': 'We couldn’t find a microphone.',
  'no-speech': 'We didn’t hear anything. Try again, a little closer.',
}

/** Turns speech into text in a box, where it can be checked and changed before saving. */
export function SpeakButton({ target }: { target: RefObject<HTMLTextAreaElement | null> }) {
  const [language] = useLanguage()
  const [listening, setListening] = useState(false)
  const [problem, setProblem] = useState('')
  const recognition = useRef<Recognition>(null)

  function drop() {
    const current = recognition.current
    recognition.current = null
    if (current) {
      current.onresult = current.onerror = current.onend = null
      current.abort()
    }
    setListening(false)
  }

  useEffect(() => {
    // Saving clears the box; words that arrive late must not land in the next note.
    const form = target.current?.form
    form?.addEventListener('reset', drop)
    return () => {
      form?.removeEventListener('reset', drop)
      drop()
    }
  }, [target])

  const { SpeechRecognition, webkitSpeechRecognition } = window as unknown as Browser
  const Recogniser = SpeechRecognition ?? webkitSpeechRecognition
  if (!Recogniser) return <p className="text-sm text-muted">To speak instead of typing, open CareCircle in Chrome.</p>

  function start() {
    const box = target.current!
    const next = new Recogniser!()
    // Android repeats words when listening continuously, so there it stops at a pause.
    next.continuous = !/Android/i.test(navigator.userAgent)
    next.interimResults = true
    next.lang = LANGUAGES[language].speech
    let before = box.value.trimEnd()
    let written = box.value
    let from = 0
    next.onresult = ({ results }) => {
      // If they typed meanwhile, keep that and carry on after it.
      if (box.value !== written) {
        before = box.value.trimEnd()
        from = Math.max(0, results.length - 1)
      }
      const heard = Array.from(results).slice(from).map((result) => result[0].transcript.trim()).filter(Boolean).join(' ')
      box.value = [before, heard].filter(Boolean).join(' ').slice(0, box.maxLength > 0 ? box.maxLength : undefined)
      written = box.value
      box.dispatchEvent(new Event('input', { bubbles: true }))
    }
    next.onerror = ({ error }) => setProblem(PROBLEMS[error] ?? 'Speech isn’t working right now. You can still type.')
    next.onend = () => {
      recognition.current = null
      setListening(false)
    }
    setProblem('')
    try {
      next.start()
      recognition.current = next
      setListening(true)
    } catch {
      setProblem('Speech isn’t working right now. You can still type.')
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          aria-pressed={listening}
          onClick={() => (listening ? recognition.current?.stop() : start())}
          className={`inline-flex min-h-12 items-center gap-2 rounded-full px-5 font-semibold transition duration-200 active:scale-95 ${listening ? 'animate-listen bg-accent text-page' : 'border border-line bg-panel hover:bg-panel-strong'}`}
        >
          <Icon name="mic" className="size-6" />
          {listening ? 'Listening… tap to stop' : 'Speak'}
        </button>
        <LanguagePicker label="Language you are speaking" disabled={listening} />
      </div>
      <p role="status" className={problem ? 'text-alert' : 'text-sm text-muted'}>
        {problem || 'Check the words before saving. Your browser’s speech service turns your voice into text.'}
      </p>
    </div>
  )
}
