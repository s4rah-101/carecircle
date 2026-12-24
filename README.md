# CareCircle

Care together. Stay connected.

A shared space for families looking after an elderly parent.
React + Tailwind, with Supabase for accounts and data.

## Set up Supabase (once)

1. Create a free project at [supabase.com](https://supabase.com). Mumbai is the closest region for India.
2. Open **SQL Editor**, paste in all of `supabase/migrations/0001_foundation.sql`, and press **Run**. Run it only once.
3. In **Authentication > URL Configuration**, set the Site URL to `http://localhost:5173`.
4. For testing with made-up accounts, turn off **Confirm email** under **Authentication > Sign In / Providers > Email**. Turn it back on before real families use the app.
5. Copy `.env.example` to `.env.local` and fill in the project URL and the **publishable** key. Never use the secret or `service_role` key here.

Supabase moves its dashboard menus around now and then, so names may differ slightly.

## Run

    npm install
    npm run dev

## Deploy (Vercel)

1. Put the project in a GitHub repository. `.env.local` is ignored, so it stays on your computer.
2. In Vercel, import that repository. It detects Vite by itself.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` as environment variables, then deploy.
4. In Supabase, set **Authentication > URL Configuration > Site URL** to the address Vercel gives you, and add `http://localhost:5173` under Redirect URLs.

`vercel.json` makes links such as `/circle` open correctly when visited directly.

## Check

    npm test        # access rules, in a local in-memory Postgres
    npm run lint
    npm run build

`npm test` runs the real migration and proves that one family cannot read or change another's records.

## Layout

- `supabase/migrations/`: tables, access rules, create/join functions
- `supabase/tests/`: access tests
- `src/lib/`: Supabase client, login state, types
- `src/pages/`, `src/components/`: screens

## Notes

- Vite stays on 7: on the development machine, Windows Smart App Control blocks the bundler in Vite 8.
- TypeScript stays on 6: version 7 crashes when the project folder's path is very long.
- Use made-up data only while building.

## CarePulse

`supabase/functions/carepulse` writes the daily and weekly summaries. Gemini only summarises journal entries, and a line is dropped if it has no real source or matches the medical-wording filter in `core.ts`. If Gemini is unavailable, an earlier AI summary for the same period is kept, or the latest entries are quoted. Tasks and visits on Home are read live from the database, not from the summary.

To set it up on a Supabase project:

1. Run `supabase/migrations/0002_carepulse.sql` in the SQL editor, after `0001_foundation.sql`.
2. Add a secret named `GEMINI_API_KEY` under Edge Functions > Secrets. Never put it in `.env.local`.
3. Deploy the three files in `supabase/functions/carepulse` as a function named `carepulse`, leaving JWT verification on.

Journal text, first names and roles are sent to Google. On Gemini's free tier Google may use that content to improve its products, so use made-up data only. Move to the paid tier and tell families about this before real use.

## Demo

`DEMO.md` is the run sheet. `supabase/demo/reset.sql` clears one made-up circle and fills it with a fresh week; it stops if that circle isn't marked as made-up. On another Supabase project, change the circle id at the top first.

## Photo credit

The Home photo (`src/assets/family.jpg`) is by Kampus Production on [Pexels](https://www.pexels.com/photo/bearded-man-showing-papers-to-a-couple-sitting-at-the-table-8439766/), free to use and edit under the Pexels licence.
