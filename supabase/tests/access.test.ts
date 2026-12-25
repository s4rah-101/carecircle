// Runs the real migration in an in-process Postgres and checks that one family
// can never reach another's data. No Supabase account needed.
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const SARAH = '00000000-0000-4000-8000-000000000001'
const RAHUL = '00000000-0000-4000-8000-000000000002'
const MEENA = '00000000-0000-4000-8000-000000000003' // caregiver
const OUTSIDER = '00000000-0000-4000-8000-000000000004' // coordinates family B

const TABLES = [
  'care_circles', 'circle_members', 'circle_invites', 'appointments',
  'care_tasks', 'journal_entries', 'carepulse_summaries', 'stories',
]

let db: PGlite
let circleA: string
let circleB: string
let codeA: string

/** Run one statement the way Supabase's API would for this user (null = logged out). */
async function as<T = Record<string, unknown>>(user: string | null, sql: string, params: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [user ?? ''])
    await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`)
    return tx.query<T>(sql, params)
  })
}
const createCircle = async (user: string, name: string) =>
  (await as<{ id: string }>(user, 'select create_circle($1) as id', [name])).rows[0].id

beforeAll(async () => {
  db = new PGlite()
  // The parts of Supabase the migration relies on, including its permissive
  // default grants, so the migration's own revokes are what is being tested.
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on functions to anon, authenticated;
  `)
  for (const file of ['0001_foundation.sql', '0002_carepulse.sql', '0003_stories.sql']) {
    await db.exec(readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'))
  }

  for (const [id, name] of [[SARAH, 'Sarah'], [RAHUL, 'Rahul'], [MEENA, 'Meena'], [OUTSIDER, 'Outsider']]) {
    await db.query('insert into auth.users values ($1, $2)', [id, { full_name: name }])
  }
  circleA = await createCircle(SARAH, 'Father A')
  circleB = await createCircle(OUTSIDER, 'Mother B')
  codeA = (await as<{ code: string }>(SARAH, 'select code from circle_invites')).rows[0].code
  await as(RAHUL, `select join_circle($1, 'family')`, [codeA])
  await as(MEENA, `select join_circle($1, 'caregiver')`, [`${codeA.slice(0, 4)}-${codeA.slice(4)}`.toLowerCase()])

  await as(SARAH, `insert into appointments (circle_id, title, starts_at) values ($1, 'Check-up', now())`, [circleA])
  await as(SARAH, `insert into care_tasks (circle_id, title, assignee_id) values ($1, 'Collect medicines', $2)`, [circleA, RAHUL])
  await as(MEENA, `insert into journal_entries (circle_id, body) values ($1, 'Seemed more tired than usual')`, [circleA])
  await db.query(`insert into carepulse_summaries (circle_id, period, period_start, content) values ($1, 'daily', current_date, '{}')`, [circleA])
  await as(MEENA, `insert into stories (circle_id, question, answer) values ($1, 'First job?', 'The railways')`, [circleA])
})

describe('inside one circle', () => {
  it('creates a profile at sign-up and gives each person the right role', async () => {
    const { rows } = await as(MEENA, `select full_name, role from circle_members join profiles on id = user_id order by full_name`)
    expect(rows).toEqual([
      { full_name: 'Meena', role: 'caregiver' },
      { full_name: 'Rahul', role: 'family' },
      { full_name: 'Sarah', role: 'coordinator' },
    ])
  })

  it.each(['appointments', 'care_tasks', 'journal_entries', 'carepulse_summaries', 'stories'])('all members see %s', async (table) => {
    for (const user of [SARAH, RAHUL, MEENA]) {
      expect((await as(user, `select * from ${table}`)).rows).toHaveLength(1)
    }
  })

  it('only the coordinator sees the join code', async () => {
    expect(codeA).toMatch(/^[A-HJ-NP-Z2-9]{8}$/)
    expect((await as(MEENA, 'select * from circle_invites')).rows).toHaveLength(0)
  })

  it('only the coordinator edits the care profile', async () => {
    expect((await as(MEENA, `update care_circles set city = 'X'`)).affectedRows).toBe(0)
    expect((await as(SARAH, `update care_circles set city = 'Ahmedabad'`)).affectedRows).toBe(1)
  })

  it('records who completed a task, and clears it on reopening', async () => {
    const done = await as(RAHUL, `update care_tasks set status = 'done' returning completed_by, completed_at`)
    expect(done.rows[0]).toMatchObject({ completed_by: RAHUL, completed_at: expect.any(Date) })
    const reopened = await as(RAHUL, `update care_tasks set status = 'pending' returning completed_by, completed_at`)
    expect(reopened.rows[0]).toEqual({ completed_by: null, completed_at: null })
  })

  it('does not let anyone post as someone else or fake a completion', async () => {
    await expect(as(RAHUL, `insert into journal_entries (circle_id, author_id, body) values ($1, $2, 'fake')`, [circleA, MEENA])).rejects.toThrow(/permission denied/)
    await expect(as(RAHUL, `update care_tasks set completed_by = $1`, [SARAH])).rejects.toThrow(/permission denied/)
  })

  it('only the person who saved a story can delete it, and nobody can rewrite it', async () => {
    await expect(as(MEENA, `update stories set answer = 'x'`)).rejects.toThrow(/permission denied/)
    await expect(as(RAHUL, `insert into stories (circle_id, author_id, question, answer) values ($1, $2, 'x', 'x')`, [circleA, MEENA])).rejects.toThrow(/permission denied/)
    expect((await as(SARAH, 'delete from stories')).affectedRows).toBe(0)
    const { rows } = await as<{ id: string }>(RAHUL, `insert into stories (circle_id, question, answer) values ($1, 'x', 'x') returning id`, [circleA])
    expect((await as(RAHUL, 'delete from stories where id = $1', [rows[0].id])).affectedRows).toBe(1)
  })

  it('does not let members promote themselves', async () => {
    await expect(as(MEENA, `update circle_members set role = 'coordinator'`)).rejects.toThrow(/permission denied/)
    await expect(as(MEENA, `select join_circle($1, 'coordinator')`, [codeA])).rejects.toThrow(/family or caregiver/)
    await as(MEENA, `select join_circle($1, 'family')`, [codeA])
    const { rows } = await as(MEENA, 'select role from circle_members where user_id = $1', [MEENA])
    expect(rows).toEqual([{ role: 'caregiver' }])
  })
})

describe('across families', () => {
  it.each(TABLES)('another family sees no rows of circle A in %s', async (table) => {
    const column = table === 'care_circles' ? 'id' : 'circle_id'
    // The rows are really there; only access rules hide them.
    expect((await db.query(`select * from ${table} where ${column} = $1`, [circleA])).rows.length).toBeGreaterThan(0)
    expect((await as(OUTSIDER, `select * from ${table} where ${column} = $1`, [circleA])).rows).toHaveLength(0)
  })

  it('another family cannot see the members\' names', async () => {
    expect((await as(OUTSIDER, 'select full_name from profiles')).rows).toEqual([{ full_name: 'Outsider' }])
  })

  it('another family cannot add to circle A', async () => {
    for (const sql of [
      `insert into care_tasks (circle_id, title) values ($1, 'x')`,
      `insert into journal_entries (circle_id, body) values ($1, 'x')`,
      `insert into appointments (circle_id, title, starts_at) values ($1, 'x', now())`,
      `insert into stories (circle_id, question, answer) values ($1, 'x', 'x')`,
    ]) {
      await expect(as(OUTSIDER, sql, [circleA])).rejects.toThrow(/row-level security/)
    }
    await expect(as(OUTSIDER, `insert into circle_members values ($1, $2, 'family')`, [circleA, OUTSIDER])).rejects.toThrow(/permission denied/)
  })

  it('another family cannot change or delete circle A\'s records', async () => {
    expect((await as(OUTSIDER, `update care_tasks set title = 'x' where circle_id = $1`, [circleA])).affectedRows).toBe(0)
    for (const table of ['care_tasks', 'journal_entries', 'appointments', 'circle_members', 'stories']) {
      expect((await as(OUTSIDER, `delete from ${table} where circle_id = $1`, [circleA])).affectedRows).toBe(0)
    }
  })

  it('records cannot be moved between circles', async () => {
    await expect(as(SARAH, 'update care_tasks set circle_id = $1', [circleB])).rejects.toThrow(/permission denied/)
  })

  it('work cannot be assigned to someone outside the circle', async () => {
    await expect(as(SARAH, `insert into care_tasks (circle_id, title, assignee_id) values ($1, 'x', $2)`, [circleA, OUTSIDER])).rejects.toThrow(/foreign key/)
  })

  it('a wrong code is refused', async () => {
    await expect(as(OUTSIDER, `select join_circle('AAAAAAAA', 'family')`)).rejects.toThrow(/does not match/)
  })
})

describe('logged out', () => {
  it.each([...TABLES, 'profiles'])('cannot read %s', async (table) => {
    await expect(as(null, `select * from ${table}`)).rejects.toThrow(/permission denied/)
  })

  it('cannot create or join a circle', async () => {
    await expect(as(null, `select create_circle('x')`)).rejects.toThrow(/permission denied/)
    await expect(as(null, `select join_circle($1, 'family')`, [codeA])).rejects.toThrow(/permission denied/)
  })
})

it('members cannot write summaries, and deleting an entry removes the summary quoting it', async () => {
  await expect(as(SARAH, `insert into carepulse_summaries (circle_id, period, period_start, content) values ($1, 'daily', '2026-01-01', '{}')`, [circleA])).rejects.toThrow(/permission denied/)
  const { rows } = await as<{ id: string }>(MEENA, `insert into journal_entries (circle_id, body) values ($1, 'Private note') returning id`, [circleA])
  await db.query(`insert into carepulse_summaries (circle_id, period, period_start, content) values ($1, 'weekly', '2026-01-01', $2)`, [circleA, { journal: [{ text: 'x', sources: [rows[0].id] }] }])
  await as(MEENA, 'delete from journal_entries where id = $1', [rows[0].id])
  const left = await as(SARAH, 'select period from carepulse_summaries')
  expect(left.rows).toEqual([{ period: 'daily' }])
})

// Last, because it removes a member.
it('someone removed loses access and their tasks become unassigned', async () => {
  expect((await as(MEENA, 'delete from circle_members where user_id = $1', [RAHUL])).affectedRows).toBe(0)
  expect((await as(SARAH, 'delete from circle_members where user_id = $1', [SARAH])).affectedRows).toBe(0)
  expect((await as(SARAH, 'delete from circle_members where user_id = $1', [RAHUL])).affectedRows).toBe(1)
  expect((await as(RAHUL, 'select * from care_tasks')).rows).toHaveLength(0)
  expect((await as(SARAH, 'select assignee_id from care_tasks')).rows).toEqual([{ assignee_id: null }])
  // The code they knew no longer lets them back in.
  await expect(as(RAHUL, `select join_circle($1, 'family')`, [codeA])).rejects.toThrow(/does not match/)
  // Someone leaving by choice does not change it.
  const code = async () => (await as(SARAH, 'select code from circle_invites')).rows
  const before = await code()
  expect((await as(MEENA, 'delete from circle_members where user_id = $1', [MEENA])).affectedRows).toBe(1)
  expect(await code()).toEqual(before)
})
