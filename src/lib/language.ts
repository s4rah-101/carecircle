import { useSyncExternalStore } from 'react'
import en from '../locales/en'

export type Key = keyof typeof en
export type Words = Record<Key, string>
export type Language = 'en' | 'hi' | 'gu' | 'mr' | 'bn' | 'pa' | 'ta' | 'te' | 'kn' | 'ml'

/** `label` is how speakers write it. Each language's words load only when someone chooses it. */
export const LANGUAGES: Record<Language, { label: string; speech: string; load: () => Promise<{ default: Words }> }> = {
  en: { label: 'English', speech: 'en-IN', load: async () => ({ default: en }) },
  hi: { label: 'हिन्दी', speech: 'hi-IN', load: () => import('../locales/hi') },
  gu: { label: 'ગુજરાતી', speech: 'gu-IN', load: () => import('../locales/gu') },
  mr: { label: 'मराठी', speech: 'mr-IN', load: () => import('../locales/mr') },
  bn: { label: 'বাংলা', speech: 'bn-IN', load: () => import('../locales/bn') },
  pa: { label: 'ਪੰਜਾਬੀ', speech: 'pa-Guru-IN', load: () => import('../locales/pa') },
  ta: { label: 'தமிழ்', speech: 'ta-IN', load: () => import('../locales/ta') },
  te: { label: 'తెలుగు', speech: 'te-IN', load: () => import('../locales/te') },
  kn: { label: 'ಕನ್ನಡ', speech: 'kn-IN', load: () => import('../locales/kn') },
  ml: { label: 'മലയാളം', speech: 'ml-IN', load: () => import('../locales/ml') },
}
export const isLanguage = (value: unknown): value is Language => typeof value === 'string' && Object.hasOwn(LANGUAGES, value)

/** The first of a phone's own languages that we have, or English. */
export const languageFor = (preferred: readonly string[]) =>
  preferred.map((tag) => tag.toLowerCase().split('-')[0]).find(isLanguage) ?? 'en'

const KEY = 'carecircle.language'
const SPEAKING = 'carecircle.speaking'
const listeners = new Set<() => void>()
let now: { language: Language; words: Words; speaking: Language | null } = { language: 'en', words: en, speaking: null }

// Storage can be switched off. A choice then lasts until the page is closed.
function recall(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function remember(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch { /* See above. */ }
}

function change(next: Partial<typeof now>) {
  now = { ...now, ...next }
  listeners.forEach((listener) => listener())
}

let wanted: Language = 'en'
async function show(language: Language) {
  wanted = language
  const { default: words } = await LANGUAGES[language].load()
  // If two are tapped quickly, the last one wins, not the slowest.
  if (wanted !== language) return
  document.documentElement.lang = language
  change({ language, words })
}

/** Switches the whole app, and remembers it on this device. */
export async function chooseLanguage(language: Language) {
  try {
    await show(language)
    remember(KEY, language)
    chooseSpeaking(language)
  } catch { /* Offline: the words we already have stay on screen. */ }
}

/** Some people read in one language and speak in another. */
export function chooseSpeaking(speaking: Language) {
  remember(SPEAKING, speaking)
  change({ speaking })
}

/** Call once before the first screen, so nobody sees a flash of the wrong language. */
export async function startLanguage() {
  const saved = recall(KEY)
  const speaking = recall(SPEAKING)
  if (isLanguage(speaking)) now.speaking = speaking
  await show(isLanguage(saved) ? saved : languageFor(navigator.languages)).catch(() => {})
}

/** Fills in the {names}. */
export function t(key: Key, values: Record<string, string | number> = {}) {
  return now.words[key].replace(/\{(\w+)\}/g, (whole, name) => String(values[name] ?? whole))
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
const useNow = () => useSyncExternalStore(subscribe, () => now)

/** The language on screen, for dates and anything else outside a component. */
export const currentLanguage = () => now.language
export const useLanguage = () => useNow().language
export function useSpeaking() {
  const { speaking, language } = useNow()
  return speaking ?? language
}
/** Gives a component the words, and redraws it when the language changes. */
export function useT() {
  useNow()
  return t
}
