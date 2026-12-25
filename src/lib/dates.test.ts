import { expect, it, vi } from 'vitest'
import { chooseLanguage } from './language'
import { dateParts, dayKey, endOfDay, formatDay, formatTime, fromInput, groupByDay, startOfPeriod, startOfToday, toInput } from './dates'

// 1:00 am on 25 Dec in India is still 24 Dec in UTC.
const now = new Date('2026-12-24T19:30:00Z')

it('uses the day in India, not UTC', () => {
  expect(dayKey(now)).toBe('2026-12-25')
  expect(startOfToday(now)).toBe('2026-12-24T18:30:00.000Z')
  expect(formatDay('2026-12-24T18:29:00Z', now)).toBe('Yesterday')
  expect(formatDay('2026-12-24T18:31:00Z', now)).toBe('Today')
  expect(formatDay('2026-12-25T18:31:00Z', now)).toBe('Tomorrow')
})

it('adds the year only when it differs', () => {
  expect(formatDay('2026-12-10T06:00:00Z', now)).not.toContain('2026')
  expect(formatDay('2027-01-10T06:00:00Z', now)).toContain('2027')
})

it('keeps a typed time unchanged through saving and editing', () => {
  expect(fromInput('2026-12-26T10:30')).toBe('2026-12-26T05:00:00.000Z')
  expect(toInput('2026-12-26T05:00:00Z')).toBe('2026-12-26T10:30')
  expect(toInput(fromInput('2026-12-26T00:15'))).toBe('2026-12-26T00:15')
  expect(formatTime('2026-12-26T05:00:00Z')).toMatch(/10:30/)
})

it('makes a task due until the end of its day', () => {
  expect(dayKey(endOfDay('2026-12-26'))).toBe('2026-12-26')
  expect(endOfDay('2026-12-26')).toBe('2026-12-26T18:29:59.000Z')
})

it('groups entries by Indian day', () => {
  const groups = groupByDay(['2026-12-24T18:31:00Z', '2026-12-24T18:29:00Z', '2026-12-24T05:00:00Z'], (x) => x)
  expect(groups.map((g) => [g.day, g.items.length])).toEqual([['2026-12-25', 1], ['2026-12-24', 2]])
})

it('starts periods at midnight in India', () => {
  const at = new Date('2026-12-24T06:00:00Z')
  expect(startOfPeriod('daily', at)).toBe('2026-12-23T18:30:00.000Z')
  expect(startOfPeriod('weekly', at)).toBe('2026-12-17T18:30:00.000Z')
})

it('writes dates in the chosen language, with the same digits', async () => {
  const now = new Date('2026-12-25T06:00:00Z')
  vi.stubGlobal('document', { documentElement: {} })
  try {
    await chooseLanguage('pa')
    expect(formatDay('2026-12-28T18:00:00Z', now)).toBe('ਸੋਮ, 28 ਦਸੰ')
    expect(formatDay('2027-01-10T06:00:00Z', now)).toBe('ਐਤ, 10 ਜਨ 2027')
    await chooseLanguage('ta')
    expect(formatDay('2026-12-25T06:00:00Z', now)).toBe('இன்று')
    expect(formatDay('2026-12-28T06:00:00Z', now)).toMatch(/\p{Script=Tamil}.*28/u)
  } finally {
    await chooseLanguage('en')
    vi.unstubAllGlobals()
  }
})

it('tears off the calendar leaf for the day in India', () => {
  expect(dateParts('2026-12-27T20:00:00Z')).toEqual({ weekday: 'Mon', day: '28', month: 'Dec' })
})
