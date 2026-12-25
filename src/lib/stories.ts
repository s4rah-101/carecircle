import { dayKey } from './dates'
import { supabase } from './supabase'

export type Story = { id: string; author_id: string | null; question: string; answer: string; created_at: string }

/** Warm, easy to answer, and unlikely to touch on a loss. */
export const QUESTIONS = [
  'What was your first job?',
  'What games did you play as a child?',
  'Which festival did you love most, and why?',
  'What did your mother cook best?',
  'Who was your best friend at school?',
  'Which film could you watch again and again?',
  'What was your home like when you were small?',
  'Which journey do you remember best?',
  'What song always makes you smile?',
  'What did you buy with your first salary?',
  'Which teacher do you still remember?',
  'What mischief did you get up to as a child?',
  'What was the first big thing you saw on television?',
  'What would you like your grandchildren to know?',
]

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
