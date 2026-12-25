import { useEffect, useRef, useState, type RefObject } from 'react'
import { chooseSpeaking, LANGUAGES, useSpeaking, useT, type Key } from '../lib/language'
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

const PROBLEMS: Record<string, Key> = {
  'not-allowed': 'micBlocked',
  'audio-capture': 'noMic',
  'no-speech': 'heardNothing',
}

/** Turns speech into text in a box, where it can be checked and changed before saving. */
export function SpeakButton({ target }: { target: RefObject<HTMLTextAreaElement | null> }) {
  const t = useT()
  const language = useSpeaking()
  const [listening, setListening] = useState(false)
  const [problem, setProblem] = useState<Key | null>(null)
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
  if (!Recogniser) return <p className="text-sm text-muted">{t('speakChrome')}</p>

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
    next.onerror = ({ error }) => setProblem(PROBLEMS[error] ?? 'speechFailed')
    next.onend = () => {
      recognition.current = null
      setListening(false)
    }
    setProblem(null)
    try {
      next.start()
      recognition.current = next
      setListening(true)
    } catch {
      setProblem('speechFailed')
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
          {t(listening ? 'listening' : 'speak')}
        </button>
        <LanguagePicker label={t('speakingIn')} value={language} onChange={chooseSpeaking} disabled={listening} />
      </div>
      <p role="status" className={problem ? 'text-alert' : 'text-sm text-muted'}>
        {t(problem ?? 'speakHint')}
      </p>
    </div>
  )
}
