# CareCircle

> **A home caregiver like Meena, who speaks Hindi or Gujarati and would rather talk than type on her low-cost phone, struggles to tell her patient's scattered family what she noticed each day, which costs the family hours of repeated calls and lets small warning signs, bills and visits slip by.**

She speaks one line in her own language. The AI turns everyone's notes into a short summary that each family member can read or hear in theirs, and every line opens the note it came from.

**Live demo:** https://s4rah-101.github.io/carecircle/

**Demo video (under 2 minutes):** https://s4rah-101.github.io/carecircle/demo.mp4 (recorded on a test copy of the app, with a made-up family and a CarePulse summary Gemini wrote earlier)

Built for Hack4Hack Code Clash 2026, Round 2: AI for Bharat.

## Try it in two minutes

No test login is needed. Any made-up email works, and there is no confirmation email. **Please enter made-up details only.**

1. Open the live demo, choose a language, and press **Create account**.
2. Start a circle for a made-up parent, for example "Papa".
3. Press **Write a note**. Press **Speak** (best in Chrome) and talk in Hindi, English or a mix, or paste these sample notes one at a time:

       Aaj Papa ne aadha lunch chhoda, bole bhookh nahi hai.
       शाम को थोड़े थके हुए लगे, इसलिए टहलने नहीं गए।
       Called him at night. He was cheerful and asked for the photo album.

4. On Home, open the pink **Papa's day** tile and press **Write today's summary**. It usually takes 3 to 9 seconds.
5. Tap any line to see the note it came from. Then change the language at the top of the page and open the summary again.

To see the family side, create a second account in a private window and join with the code on the **Circle** page.

## What is real and what is not

| Real and working | Not real, or not finished |
| --- | --- |
| Accounts, circles, tasks, visits, journal and memory book, saved in a live database | The family in our pitch (Papa, Sarah, Rahul, Meena) and all their records are made up |
| AI summaries by Google Gemini, called from our server function | Summaries need the internet. The app does not work offline |
| Speaking a note, and hearing a summary, through the browser's own speech tools | Speech quality depends on the browser and phone. We have not measured it |
| The whole app in English and nine Indian languages, and AI translation of summaries | The app's translations are a first draft and still need fluent speakers to check them |
| Access rules that keep each family's records private, with automated tests | Email confirmation is off so that judges can get in quickly |

There are no mock screens.

## How the AI is used, and kept honest

- **It does the reading.** Notes arrive in any language or a mix. Gemini turns a day or week of them into a few plain lines, and picks out notes worth reading in full.
- **Every line has a source.** A line that doesn't point to a real note is dropped by our code, not left to the AI.
- **It doesn't diagnose or advise.** Lines that match our medical-wording filter are dropped. No filter is perfect, which is why the original note is one tap away.
- **When it can't answer, it says so.** If the AI is busy or its reply fails the checks, the family sees the notes themselves, or the earlier summary.
- **Translations are checked too.** One with a missing line, the wrong script or added medical wording is refused, and the English stays.
- **Speed and cost.** We use a small, fast Gemini model with a second one as backup. Each summary and translation is saved, so opening it again costs nothing.

## Tech used

React 19, TypeScript, Vite and Tailwind CSS for the website. Supabase for login, the Postgres database, its row-level access rules and the server function. Google Gemini for summaries and translations. The browser's Web Speech tools for voice. GitHub Pages for hosting. Built with help from Claude Code, an AI coding assistant.

# Run it yourself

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

## Live site (GitHub Pages)

https://s4rah-101.github.io/carecircle/

It serves the `gh-pages` branch, which holds only the built files. To update it, run `npm run build:pages` with `.env.local` in place, then commit the contents of `dist` to that branch and push. Pushing to `main` does not change the site. In a fork, change `/carecircle/` in that script to the repository's name.

## Deploy elsewhere (Vercel)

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

Home is one circle (`src/components/Home.tsx`, drawn by `Ring.tsx`) beside a few large tiles: the next visit, CarePulse, today's memory question and the page to show the elder.

- **Gaps** are open tasks, and visits nobody is going to yet. Overdue or unclaimed ones are thin threads.
- **Coloured pieces** are tasks finished and notes written today, in the colour of whoever did them. `piecesFor` in `src/lib/ring.ts` decides what is shown.
- **Badges** on the pieces carry a person's initial, or a plus while nobody has it. They are outlines until the piece is done.
- **Sliding** around the circle shows each piece in the centre. **Holding** the button finishes a task. With a keyboard or screen reader, each piece is a button and one press is enough.
- **Caregivers** see only their own pieces. Family members see everyone's.
- When nothing is left, the pieces join up. It shows what the family does, never anyone's health.
- **Show** opens `/together`, a large screen for the person being cared for. Journal notes are left out of it on purpose.

Each page has its own colour, set in `AppShell.tsx` and used by its banner and buttons. Headings are in Baloo, a family drawn for every script we use; a browser downloads only the script on screen.

All movement stops for anyone whose device is set to reduce motion.

## Voice, languages and the memory book

- **The whole app** is in English, Hindi, Gujarati, Marathi, Bengali, Punjabi, Tamil, Telugu, Kannada and Malayalam. It starts in the phone's language, and the login page shows every language in its own script. After that the menu at the top changes it. The choice stays on that device.
- The words are in `src/locales`, one file per language. TypeScript refuses a file with a missing phrase. To add a language, add its file, one line in `src/lib/language.ts` and one in `supabase/functions/carepulse/core.ts`.
- **The translations are a first draft.** Have a fluent speaker read each one before real families use it.
- What people type (tasks, notes, visits, memories) stays in the language they wrote it in. Only CarePulse summaries are translated.
- **Speak** uses the browser's own speech recognition (best in Chrome), in any of the ten languages. The browser's provider processes the audio; CareCircle stores only the text someone saves.
- **CarePulse in your language** translates the English summary, because the medical-wording checks only understand English. A translation is refused as a whole if a line is missing, in the wrong script, or adds medical wording. **Listen** reads it aloud if the device has a voice for that language.
- **The memory book** (`stories` table, `supabase/migrations/0003_stories.sql`) keeps answers to one question a day. The AI never receives it.
