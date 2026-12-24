import { expect, it } from 'vitest'
import { looseEnds } from './dashboard'
import { startOfPeriod } from './dates'

const NOW = new Date('2026-12-24T06:00:00Z')

it('lists only what is overdue or has nobody on it', () => {
  const pending = [
    { id: '1', title: 'Pay bill', assignee_id: 'sarah', due_at: '2026-12-22T18:29:59Z' },
    { id: '2', title: 'Late and nobody', assignee_id: null, due_at: '2026-12-23T18:29:59Z' },
    { id: '3', title: 'Fine', assignee_id: 'rahul', due_at: '2026-12-24T18:29:59Z' },
    { id: '4', title: 'No date', assignee_id: null, due_at: null },
  ]
  const visits = [
    { id: '5', title: 'Eye check', starts_at: '2026-12-26T05:00:00Z', companion_id: null },
    { id: '6', title: 'Dentist', starts_at: '2026-12-27T05:00:00Z', companion_id: 'sarah' },
  ]
  expect(looseEnds(pending, visits, NOW).map((x) => [x.id, x.why])).toEqual([
    ['1', 'overdue'], ['2', 'overdue'], ['4', 'nobody assigned'], ['5', 'nobody going'],
  ])
  expect(looseEnds([], [], NOW)).toEqual([])
})

it('starts periods at midnight in India', () => {
  expect(startOfPeriod('daily', NOW)).toBe('2026-12-23T18:30:00.000Z')
  expect(startOfPeriod('weekly', NOW)).toBe('2026-12-17T18:30:00.000Z')
})
