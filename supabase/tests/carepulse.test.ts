import { describe, expect, it } from 'vitest'
import { periodStartDay } from '../../src/lib/dates.ts'
import { type Entry, indiaDay, modelInput, periodStart, writeUp } from '../functions/carepulse/core.ts'

const entry = (id: string, body: string, author = 'Meena Test'): Entry => ({
  id, body, author, role: 'caregiver', category: 'observation', created_at: '2026-12-24T06:00:00Z',
})
const TIRED = entry('id-tired', 'Father seemed more tired than usual today.')
const LUNCH = entry('id-lunch', 'Ate all of lunch.')
const ENTRIES = [TIRED, LUNCH]
const reply = (journal: unknown, review: unknown = []) => JSON.stringify({ journal, review })
const GOOD = { text: 'Meena noted that he seemed more tired than usual.', refs: ['J1'] }

describe('period', () => {
  it('starts at midnight in India', () => {
    const now = new Date('2026-12-24T19:30:00Z') // 1 am on the 25th in India
    expect(periodStart('daily', now).toISOString()).toBe('2026-12-24T18:30:00.000Z')
    expect(indiaDay(periodStart('daily', now))).toBe('2026-12-25')
    expect(indiaDay(periodStart('weekly', now))).toBe('2026-12-19')
    // The app looks summaries up by the same day the function saves them under.
    for (const period of ['daily', 'weekly'] as const) {
      expect(periodStartDay(period, now)).toBe(indiaDay(periodStart(period, now)))
    }
  })
})

describe('what the AI may say', () => {
  it('links each line to the entries behind it', () => {
    expect(writeUp(reply([{ text: 'He was tired but ate lunch.', refs: ['J1', 'J2', 'J2'] }], [GOOD]), ENTRIES)).toEqual({
      journal: [{ text: 'He was tired but ate lunch.', sources: ['id-tired', 'id-lunch'] }],
      review: [{ text: GOOD.text, sources: ['id-tired'] }],
      written_by: 'ai',
    })
  })

  it.each([
    ['no source', { text: 'He slept well.', refs: [] }],
    ['an invented source', { text: 'He slept well.', refs: ['J9'] }],
    ['a partly invented source', { text: 'He slept well.', refs: ['J1', 'J0'] }],
    ['a malformed line', { text: 42, refs: ['J1'] }],
    ['a diagnosis', { text: 'His tiredness may have been caused by anaemia.', refs: ['J1'] }],
    ['a sign of illness', { text: 'Tiredness can be a sign of illness.', refs: ['J1'] }],
    ['advice', { text: 'He should see a doctor.', refs: ['J1'] }],
    ['a medicine change', { text: 'Try reducing his dosage.', refs: ['J1'] }],
    ['urgency', { text: 'This needs urgent attention.', refs: ['J1'] }],
    ['false reassurance', { text: 'There were no new concerns.', refs: ['J1'] }],
  ])('drops a line with %s', (_name, bad) => {
    const result = writeUp(reply([GOOD, bad], [bad]), ENTRIES)
    expect(result.journal.map((l) => l.text)).toEqual([GOOD.text])
    expect(result.review).toEqual([])
  })

  it('uses the review lines when the model leaves the journal empty', () => {
    const line = { text: GOOD.text, sources: ['id-tired'] }
    expect(writeUp(reply([], [GOOD]), ENTRIES)).toEqual({ journal: [line], review: [line], written_by: 'ai' })
  })

  it('may repeat medical wording that a person recorded', () => {
    const recorded = entry('id-doc', 'Doctor said to stop the tablets, he should rest.')
    const line = { text: 'Meena wrote that the doctor said to stop the tablets and he should rest.', refs: ['J1'] }
    expect(writeUp(reply([line]), [recorded]).written_by).toBe('ai')
    expect(writeUp(reply([line]), [LUNCH]).written_by).toBe('quotes')
  })
})

describe('when the AI is no use', () => {
  it.each([
    ['is unavailable', null],
    ['returns something other than JSON', 'Sure! Here is'],
    ['returns the wrong shape', '{"journal":"text"}'],
    ['returns null', 'null'],
    ['returns only unusable lines', reply([{ text: 'He should rest.', refs: ['J1'] }])],
  ])('quotes the entries if it %s', (_name, raw) => {
    const result = writeUp(raw, ENTRIES)
    expect(result.written_by).toBe('quotes')
    expect(result.journal).toEqual([
      { text: 'Meena wrote: “Father seemed more tired than usual today.”', sources: ['id-tired'] },
      { text: 'Meena wrote: “Ate all of lunch.”', sources: ['id-lunch'] },
    ])
  })

  it('says nothing was recorded rather than that all is well', () => {
    expect(writeUp(null, [])).toEqual({ journal: [], review: [], written_by: 'nothing_recorded' })
  })
})

it('sends first names only, and no ids', () => {
  const sent = modelInput(ENTRIES)
  expect(sent).toContain('Meena (caregiver)')
  expect(sent).not.toContain('Meena Test')
  expect(sent).not.toContain('id-tired')
})
