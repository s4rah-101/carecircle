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

1. Run `supabase/migrations/0002_carepulse.sql` and then `0003_stories.sql` in the SQL editor, after `0001_foundation.sql`. Run each only once.
2. Add a secret named `GEMINI_API_KEY` under Edge Functions > Secrets. Never put it in `.env.local`.
3. Deploy the three files in `supabase/functions/carepulse` as a function named `carepulse`, leaving JWT verification on.

Journal text, first names and roles are sent to Google. On Gemini's free tier Google may use that content to improve its products, so use made-up data only. Move to the paid tier and tell families about this before real use.

## Demo

`DEMO.md` is the run sheet. `supabase/demo/reset.sql` clears one made-up circle and fills it with a fresh week; it stops if that circle isn't marked as made-up. On another Supabase project, change the circle id at the top first.

## The circle

Home is one circle (`src/components/Home.tsx`, drawn by `Ring.tsx`), and it is the app's only illustration.

- **Gaps** are open tasks, and visits nobody is going to yet. Overdue or unclaimed ones are thin threads.
- **Coloured pieces** are tasks finished and notes written today, in the colour of whoever did them. `piecesFor` in `src/lib/ring.ts` decides what is shown.
- **Sliding** around the circle shows each piece in the centre. **Holding** the button finishes a task. With a keyboard or screen reader, each piece is a button and one press is enough.
- **Caregivers** see only their own pieces. Family members see everyone's.
- When nothing is left, the pieces join up. It shows what the family does, never anyone's health.
- **Show** opens `/together`, a large screen for the person being cared for. Journal notes are left out of it on purpose.

All movement stops for anyone whose device is set to reduce motion.

## Voice, languages and the memory book

- **Speak** uses the browser's own speech recognition (best in Chrome), in English, Hindi or Gujarati. The browser's provider processes the audio; CareCircle stores only the text someone saves.
- **CarePulse in Hindi or Gujarati** translates the English summary, because the medical-wording checks only understand English. A translation is refused as a whole if a line is missing, in the wrong script, or adds medical wording. **Listen** reads it aloud if the device has a voice for that language.
- **The memory book** (`stories` table, `supabase/migrations/0003_stories.sql`) keeps answers to one question a day. The AI never receives it.
