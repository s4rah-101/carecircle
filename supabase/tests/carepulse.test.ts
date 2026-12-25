import { describe, expect, it } from 'vitest'
import { periodStartDay } from '../../src/lib/dates.ts'
import { type Entry, indiaDay, modelInput, periodStart, readTranslation, translationInput, writeUp } from '../functions/carepulse/core.ts'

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

describe('translations', () => {
  const pulse = writeUp(reply([{ text: 'He ate all of his lunch.', refs: ['J2'] }], [GOOD]), ENTRIES)
  const [ATE, TIRED_HI] = ['उन्होंने पूरा खाना खाया।', 'मीना ने बताया कि वे ज़्यादा थके लग रहे थे।']
  const lines = (...texts: string[]) => JSON.stringify({ lines: texts.map((text, i) => ({ ref: `L${i + 1}`, text })) })

  it('keeps each line in its place, even if the reply is out of order', () => {
    const mixed = JSON.stringify({ lines: [{ ref: 'L2', text: TIRED_HI }, { ref: 'L1', text: ATE }] })
    expect(readTranslation(mixed, pulse, 'hi')).toEqual({ journal: [ATE], review: [TIRED_HI] })
    expect(readTranslation(lines('તેમણે બધું જમવાનું ખાધું.', 'મીનાએ કહ્યું કે તેઓ વધારે થાકેલા લાગતા હતા.'), pulse, 'gu')).not.toBeNull()
  })

  it.each([
    ['no reply', null],
    ['a missing line', lines(ATE)],
    ['an extra line', lines(ATE, TIRED_HI, ATE)],
    ['a repeated line', JSON.stringify({ lines: [{ ref: 'L1', text: ATE }, { ref: 'L1', text: ATE }] })],
    ['a line left in English', lines(ATE, GOOD.text)],
    ['the wrong script', lines(ATE, 'મીનાએ કહ્યું કે તેઓ થાકેલા હતા.')],
    ['added advice', lines(ATE, `${TIRED_HI} डॉक्टर की सलाह लें।`)],
    ['added urgency', lines(ATE, 'यह गंभीर है।')],
  ])('refuses the whole translation for %s', (_name, raw) => {
    expect(readTranslation(raw, pulse, 'hi')).toBeNull()
  })

  it('sends only the approved lines', () => {
    expect(JSON.parse(translationInput(pulse))).toEqual([{ ref: 'L1', text: 'He ate all of his lunch.' }, { ref: 'L2', text: GOOD.text }])
  })
})

describe.each([
  ['hi', 'उन्होंने पूरा खाना खाया।', 'यह गंभीर है।'],
  ['gu', 'તેમણે બધું જમવાનું ખાધું.', 'આ ગંભીર છે.'],
  ['mr', 'त्यांनी सगळे जेवण केले.', 'हे गंभीर आहे.'],
  ['bn', 'তিনি সব খাবার খেয়েছেন।', 'এটা গুরুতর।'],
  ['pa', 'ਉਨ੍ਹਾਂ ਨੇ ਸਾਰਾ ਖਾਣਾ ਖਾਧਾ।', 'ਇਹ ਗੰਭੀਰ ਹੈ।'],
  ['ta', 'அவர் முழு உணவையும் சாப்பிட்டார்.', 'இது தீவிரமானது.'],
  ['te', 'వారు భోజనం మొత్తం తిన్నారు.', 'ఇది తీవ్రమైనది.'],
  ['kn', 'ಅವರು ಪೂರ್ತಿ ಊಟ ಮಾಡಿದರು.', 'ಇದು ಗಂಭೀರವಾಗಿದೆ.'],
  ['ml', 'അവർ ഭക്ഷണം മുഴുവൻ കഴിച്ചു.', 'ഇത് ഗുരുതരമാണ്.'],
] as const)('a summary in %s', (language, plain, alarming) => {
  const pulse = { journal: [{ text: 'He ate all of his lunch.', sources: ['1'] }], review: [], written_by: 'ai' as const }
  const say = (text: string) => readTranslation(JSON.stringify({ lines: [{ ref: 'L1', text }] }), pulse, language)
  it('keeps a faithful line, and refuses added alarm or English', () => {
    expect(say(plain)?.journal).toEqual([plain])
    expect(say(alarming)).toBeNull()
    expect(say('He ate all of his lunch.')).toBeNull()
  })
})
