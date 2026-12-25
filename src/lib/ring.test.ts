import { expect, it } from 'vitest'
import { pieceAt, piecesFor } from './ring'
import { skyAt } from './sky'

const loadedAt = new Date('2026-12-24T12:00:00Z')
const task = (id: string, assignee_id: string | null, due_at: string | null = null) => ({ id, title: id, notes: null, assignee_id, due_at })
const data = {
  loadedAt,
  done: [
    { id: 'b', title: 'Sheets', completed_at: '2026-12-24T06:00:00+00:00', completed_by: 'meena' },
    { id: 'old', title: 'Old', completed_at: '2026-12-22T06:00:00+00:00', completed_by: 'rahul' },
  ],
  pending: [task('a', 'meena'), task('d', null), task('f', 'rahul', '2026-12-23T18:29:59+00:00')],
  visits: [
    { id: 'c', title: 'Physio', starts_at: '2026-12-28T04:00:00+00:00', companion_id: null },
    { id: 'e', title: 'Check-up', starts_at: '2026-12-26T04:00:00+00:00', companion_id: 'sarah' },
  ],
  updates: [
    { id: 'g', author_id: 'rahul', created_at: '2026-12-24T07:00:00+00:00' },
    { id: 'h', author_id: 'rahul', created_at: '2026-12-23T07:00:00+00:00' },
  ],
}

it('leaves a gap for whatever still needs someone, and closes what was done today', () => {
  const { pieces, left, whole } = piecesFor(data)
  expect(pieces.map((p) => `${p.id} ${p.closed ? `closed by ${p.by}` : p.loose ? 'loose' : 'open'}`)).toEqual([
    'a open', 'b closed by meena', 'c loose', 'd loose', 'f loose', 'g closed by rahul',
  ])
  expect([left, whole]).toEqual([4, false])
})

it('shows one person only their part', () => {
  expect(piecesFor(data, 'meena').pieces.map((p) => p.id)).toEqual(['a', 'b'])
})

it('is whole only when something was done and nothing is left', () => {
  expect(piecesFor({ ...data, pending: [], visits: [] }).whole).toBe(true)
  expect(piecesFor({ loadedAt, done: [], pending: [], visits: [], updates: [] })).toEqual({ pieces: [], left: 0, whole: false })
})

it('counts every open piece, but never draws too many', () => {
  const { pieces, left } = piecesFor({ ...data, pending: Array.from({ length: 30 }, (_, i) => task(`t${i}`, null)) })
  expect([pieces.length, left]).toEqual([14, 31])
})

it('finds the piece under a finger, clockwise from the top', () => {
  expect([pieceAt(1, -9, 4), pieceAt(9, 1, 4), pieceAt(-1, 9, 4), pieceAt(-1, -9, 4)]).toEqual([0, 1, 2, 3])
})

it('follows the light in India', () => {
  const at = (time: string) => skyAt(new Date(`2026-12-24T${time}:00+05:30`))
  expect(['02:00', '06:30', '12:00', '18:00', '21:00'].map(at)).toEqual(['night', 'dawn', 'day', 'dusk', 'night'])
})
