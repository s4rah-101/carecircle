# CareCircle demo run sheet

Everything in the demo family is made up. Your spoken words for each slide are in the deck's speaker notes.

## 30 minutes before

1. Start the website. In the `carecircle` folder, run:

       npm run dev -- --port 5174 --strictPort

2. In your browser, open these three tabs in this order. Each address keeps its own login, so all three people can be logged in at once.
   - Meena: http://meena.localhost:5174
   - Rahul: http://rahul.localhost:5174/tasks
   - Sarah: http://localhost:5174
3. Reset the demo. In Supabase, open the SQL Editor, open the saved query **CareCircle demo reset** (or paste in `supabase/demo/reset.sql`), press **Run**, and confirm. It deletes everything recorded in Papa's circle and adds a fresh made-up week that ends now. It touches no other circle.
4. Refresh all three tabs. As Sarah, press **Write today's summary**, then **This week** and **Write this week's summary**. If a summary only quotes the notes, wait a minute and press **Update summary**.
5. Go back to **Today**, and leave Sarah's tab on Home.
6. Zoom the browser to about 125% and turn off notifications.

Reset on the day of the demo, not the day before, so that "today" is right.

## 3 minutes

| Time | Show | Do |
| --- | --- | --- |
| 0:00 | Slide 1, CareCircle | Speak |
| 0:15 | Slide 2, the questions | Speak |
| 0:45 | Slide 3, one circle | Speak |
| 1:05 | Slide 4, Papa's week, live | Switch to the browser |
| 1:10 | **Meena's tab** | Type the note below, press **Add update** |
| 1:30 | **Rahul's tab** | Tick **Find last month's reports** |
| 1:40 | **Sarah's tab** | Refresh. Point at **Needs sorting out**, then press **Update summary** |
| 2:00 | Sarah, **This week** | Point at **Worth reading in full**. Tap a line to open the original note |
| 2:20 | Slide 5, CarePulse | Speak |
| 2:45 | Slide 6, close | Speak |

Meena's note, ready to paste:

> Looked through the old photo album together. He smiled and named everyone in it.

What to say during the demo:

- **Meena:** "Meena is with Papa today. She writes one line, in her own words."
- **Rahul:** "Rahul found the reports for Saturday's check-up. One tick, and everyone knows." (Say the day shown on the screen.)
- **Sarah:** "Sarah hasn't called anyone. She can see one bill is overdue, and nobody is going to physiotherapy yet."
- **While the summary updates:** "The AI reads only the family's notes. It repeats what people saw, and leaves the judgement to them."
- **This week:** "A tired evening and a half-eaten lunch, on different days. Easy to miss apart."

## 5 minutes

- After Rahul's tick, open **Visits** in his tab, edit **Physiotherapy session**, and choose him to go along. When Sarah refreshes, it leaves her list. (30 seconds)
- After slide 5, show slide 7, How it works. (45 seconds)
- Give each slide a little more time. (45 seconds)

## If something goes wrong

- **The summary is slow:** in tests it took 3 to 9 seconds, and sometimes over 20. Keep talking and move to **This week**, which you wrote beforehand. Never update the weekly summary on stage.
- **The AI doesn't answer:** the earlier summary stays on screen. Say so, it is a feature.
- **No internet, or a page won't load:** play the backup video.

## Record the backup video

1. Do steps 1 to 6 above.
2. Press **Windows + Shift + R**, select the browser area, and press **Start**.
3. Do the demo from 1:10 to 2:20, slowly, without speaking.
4. Stop and save it to your laptop, not only online. Watch it once all the way through.
5. Reset the demo again.

## Likely questions

- **Is this medical advice?** No. It repeats what the family wrote, and a filter drops lines with medical wording. No filter is perfect, so every line links to the original note.
- **Is the data private?** Only members of a circle can read its records, and automated tests check that. The journal text, first names and roles go to Google's Gemini to write the summary. The free plan is used with made-up data only. Real families need the paid plan and a clear explanation first.
- **Why not a WhatsApp group?** A chat is good for talking. It doesn't tell you what is overdue, who is going on Monday, or how the week went.
- **Does the parent need to use it?** No.
- **Has a real family used it?** Not yet. That is the next step.
