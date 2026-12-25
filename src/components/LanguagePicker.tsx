import { chooseLanguage, LANGUAGES, useLanguage, useT, type Language } from '../lib/language'
import { Icon } from './Icon'

const ALL = Object.keys(LANGUAGES) as Language[]

/** A small menu, with every language written the way its speakers write it. */
export function LanguagePicker({ label, value, onChange, disabled }: { label: string; value: Language; onChange: (language: Language) => void; disabled?: boolean }) {
  return (
    <label className="inline-flex min-h-12 items-center gap-1.5 rounded-full border border-line bg-field pl-3 text-muted focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-accent has-disabled:opacity-60">
      <Icon name="language" className="size-5 shrink-0" />
      <span className="sr-only">{label}</span>
      <select value={value} disabled={disabled} onChange={(event) => onChange(event.target.value as Language)} className="min-h-12 rounded-full bg-transparent pr-2 font-semibold text-ink outline-none">
        {ALL.map((key) => <option key={key} value={key} lang={key}>{LANGUAGES[key].label}</option>)}
      </select>
    </label>
  )
}

/** Every language in plain sight, for someone who can't read the page yet. */
export function LanguageWall() {
  const language = useLanguage()
  const t = useT()
  return (
    <div role="group" aria-label={t('language')} className="flex flex-wrap justify-center gap-1.5">
      {ALL.map((key) => (
        <button
          key={key}
          type="button"
          lang={key}
          aria-pressed={language === key}
          onClick={() => void chooseLanguage(key)}
          className={`min-h-11 rounded-full px-3.5 font-semibold transition-colors duration-300 ${language === key ? 'bg-accent text-page' : 'text-muted hover:text-ink'}`}
        >
          {LANGUAGES[key].label}
        </button>
      ))}
    </div>
  )
}
