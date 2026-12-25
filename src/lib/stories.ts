import en from '../locales/en'
import { dayKey } from './dates'
import { t } from './language'
import { supabase } from './supabase'

export type Story = { id: string; author_id: string | null; question: string; answer: string; created_at: string }

// Warm, easy to answer, and unlikely to touch on a loss.
const KEYS = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10', 'q11', 'q12', 'q13', 'q14'] as const

/** Always saved in English, so the book stays one book however many languages a family uses. */
export const QUESTIONS: string[] = KEYS.map((key) => en[key])

/** A saved question, in the language on screen. */
export function sayQuestion(question: string) {
  const key = KEYS[QUESTIONS.indexOf(question)]
  return key ? t(key) : question
}

/** The same question for everyone all day, passing over any already in the book. */
export function questionFor(answered: string[], now: Date, skip = 0) {
  const left = QUESTIONS.filter((question) => !answered.includes(question))
  const from = left.length ? left : QUESTIONS
  const day = Math.floor(Date.parse(dayKey(now)) / 86_400_000)
  return from[(day + skip) % from.length]
}

export async function loadStories(circleId: string) {
  const { data, error } = await supabase
    .from('stories')
    .select('id, author_id, question, answer, created_at')
    .eq('circle_id', circleId)
    .order('created_at', { ascending: false })
    .overrideTypes<Story[], { merge: false }>()
  if (error) throw error
  return data
}
