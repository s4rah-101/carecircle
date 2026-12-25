import { LANGUAGES, useLanguage, type Language } from '../lib/language'

export function LanguagePicker({ label, disabled, onPick }: { label: string; disabled?: boolean; onPick?: (language: Language) => void }) {
  const [language, choose] = useLanguage()
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-full border border-line bg-field p-1 text-base">
      {(Object.keys(LANGUAGES) as Language[]).map((key) => (
        <button
          key={key}
          type="button"
          lang={key}
          disabled={disabled}
          aria-pressed={language === key}
          onClick={() => {
            choose(key)
            onPick?.(key)
          }}
          className={`min-h-11 rounded-full px-3 font-semibold transition duration-300 disabled:opacity-60 ${language === key ? 'bg-accent text-page' : 'text-muted hover:text-ink'}`}
        >
          {LANGUAGES[key].label}
        </button>
      ))}
    </div>
  )
}
