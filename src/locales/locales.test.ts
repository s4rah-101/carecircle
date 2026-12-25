import { describe, expect, it } from 'vitest'
import { LANGUAGES, languageFor, type Key, type Language } from '../lib/language'
import en from './en'

const SCRIPT = { hi: 'Devanagari', mr: 'Devanagari', gu: 'Gujarati', bn: 'Bengali', pa: 'Gurmukhi', ta: 'Tamil', te: 'Telugu', kn: 'Kannada', ml: 'Malayalam' }
const names = (text: string) => new Set(text.match(/\{\w+\}/g))

describe.each(Object.entries(SCRIPT))('%s', (language, script) => {
  it('has every phrase, in its own script, with no name the page would not fill in', async () => {
    const { default: words } = await LANGUAGES[language as Language].load()
    expect(Object.keys(words).sort()).toEqual(Object.keys(en).sort())
    for (const key of Object.keys(en) as Key[]) {
      if (key !== 'dayAtTime') expect(words[key], key).toMatch(new RegExp(`\\p{Script=${script}}`, 'u'))
      expect([...names(words[key])].filter((name) => !names(en[key]).has(name)), key).toEqual([])
      // Counts, days and emails must never go missing. Only a person's name may be left out.
      expect([...names(en[key])].filter((name) => name !== '{name}' && !names(words[key]).has(name)), key).toEqual([])
    }
  })

  it('never offers a choice that looks the same as another', async () => {
    const { default: w } = await LANGUAGES[language as Language].load()
    for (const group of [[w.today, w.tomorrow, w.yesterday], [w.family, w.caregiver, w.coordinator], [w.holdToFinish, w.undo], [w.general, w.meals, w.mood, w.activity, w.observation]])
      expect(new Set(group).size).toBe(group.length)
  })
})

it('starts in the phone’s language when we have it', () => {
  expect([languageFor(['ta-IN', 'en-IN']), languageFor(['fr', 'BN']), languageFor(['fr'])]).toEqual(['ta', 'bn', 'en'])
})
