import { useSyncExternalStore } from 'react'

export type Language = 'en' | 'hi' | 'gu'

/** `label` is how speakers write it; `name` is for sentences in English. */
export const LANGUAGES: Record<Language, { label: string; name: string; speech: string }> = {
  en: { label: 'English', name: 'English', speech: 'en-IN' },
  hi: { label: 'हिन्दी', name: 'Hindi', speech: 'hi-IN' },
  gu: { label: 'ગુજરાતી', name: 'Gujarati', speech: 'gu-IN' },
}

const KEY = 'carecircle.language'
const listeners = new Set<() => void>()

function read(): Language {
  try {
    const saved = localStorage.getItem(KEY)
    return saved === 'hi' || saved === 'gu' ? saved : 'en'
  } catch {
    return 'en' // Storage can be switched off.
  }
}
let chosen = read()

function choose(language: Language) {
  chosen = language
  try {
    localStorage.setItem(KEY, language)
  } catch { /* It still applies until the page is closed. */ }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/** The language this person speaks and reads in, remembered on this device. */
export const useLanguage = () => [useSyncExternalStore(subscribe, () => chosen), choose] as const
