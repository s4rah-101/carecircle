import { expect, it } from 'vitest'
import { QUESTIONS, questionFor } from './stories'

const now = new Date('2026-12-24T06:00:00Z')

it('keeps one question all day in India and moves on the next', () => {
  expect(questionFor([], new Date('2026-12-24T17:00:00Z'))).toBe(questionFor([], now))
  expect(questionFor([], new Date('2026-12-24T19:00:00Z'))).not.toBe(questionFor([], now))
})

it('passes over answered questions, offers another, and never runs out', () => {
  const first = questionFor([], now)
  expect(questionFor([first], now)).not.toBe(first)
  expect(questionFor([], now, 1)).not.toBe(first)
  expect(QUESTIONS).toContain(questionFor(QUESTIONS, now, 99))
})
