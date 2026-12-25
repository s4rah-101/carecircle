// The demo reset deletes data, so prove it only ever touches the demo circle.
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, expect, it } from 'vitest'

const [SARAH, RAHUL, MEENA] = [1, 2, 3].map((n) => `00000000-0000-4000-8000-00000000000${n}`)
const DEMO = '749661b3-64a8-463e-a9b9-68d649e3c677'
const OTHER = '11111111-1111-4111-8111-111111111111'
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const RESET = read('../demo/reset.sql')
let db: PGlite

const counts = async (circle: string) =>
  (await db.query<{ n: string }>(
    `select concat_ws(' ', (select count(*) from journal_entries where circle_id = $1), (select count(*) from care_tasks where circle_id = $1),
      (select count(*) from appointments where circle_id = $1), (select count(*) from carepulse_summaries where circle_id = $1), (select count(*) from stories where circle_id = $1)) as n`, [circle])).rows[0].n

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
  `)
  await db.exec(read('../migrations/0001_foundation.sql'))
  await db.exec(read('../migrations/0002_carepulse.sql'))
  await db.exec(read('../migrations/0003_stories.sql'))
  for (const [id, name] of [[SARAH, 'Sarah'], [RAHUL, 'Rahul test'], [MEENA, 'Meena test']]) {
    await db.query('insert into auth.users values ($1, $2)', [id, { full_name: name }])
  }
  for (const [id, notes] of [[DEMO, 'Made-up test profile.'], [OTHER, 'A real family']]) {
    await db.query(`insert into care_circles (id, elder_name, notes) values ($1, 'Papa', $2)`, [id, notes])
    for (const [user, role] of [[SARAH, 'coordinator'], [RAHUL, 'family'], [MEENA, 'caregiver']]) {
      await db.query('insert into circle_members values ($1, $2, $3)', [id, user, role])
    }
    await db.query(`insert into journal_entries (circle_id, author_id, body) values ($1, $2, 'Old note')`, [id, MEENA])
    await db.query(`insert into stories (circle_id, question, answer) values ($1, 'Old', 'Old')`, [id])
    await db.query(`insert into carepulse_summaries (circle_id, period, period_start, content) values ($1, 'daily', '2026-01-01', '{}')`, [id])
  }
})

it('gives the same demo every time and leaves other circles alone', async () => {
  for (let run = 0; run < 2; run++) {
    await db.exec(RESET)
    expect(await counts(DEMO)).toBe('7 7 3 0 3')
    expect(await counts(OTHER)).toBe('1 0 0 1 1')
  }
  const { rows } = await db.query('select full_name from profiles order by id')
  expect(rows).toEqual([{ full_name: 'Sarah' }, { full_name: 'Rahul Sharma' }, { full_name: 'Meena Patel' }])
})

it('never puts anything recorded in the future, and keeps two updates today', async () => {
  const { rows } = await db.query<{ future: number; today: number }>(`
    select count(*) filter (where created_at > now())::int as future,
           count(*) filter (where (created_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date)::int as today
    from journal_entries where circle_id = $1`, [DEMO])
  expect(rows).toEqual([{ future: 0, today: 2 }])
})

it('stops without changing anything if the circle is no longer marked as made-up', async () => {
  await db.query(`update care_circles set notes = 'Our real father' where id = $1`, [DEMO])
  await db.query(`insert into journal_entries (circle_id, body) values ($1, 'Real note')`, [DEMO])
  await expect(db.exec(RESET)).rejects.toThrow(/not the made-up demo circle/)
  expect(await counts(DEMO)).toBe('8 7 3 0 3')
})
