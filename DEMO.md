# CareCircle demo run sheet

Everything in the demo family is made up. Your spoken words for each slide are in the deck's speaker notes.

## 30 minutes before

1. Start the website. In the `carecircle` folder, run:

       npm run dev -- --port 5174 --strictPort

2. In **Chrome**, open these three tabs in this order. Each address keeps its own login, so all three people can be logged in at once.
   - Meena: http://meena.localhost:5174
   - Rahul: http://rahul.localhost:5174
   - Sarah: http://localhost:5174
3. Reset the demo. In Supabase, open the SQL Editor, open the saved query **CareCircle demo reset** (or paste in `supabase/demo/reset.sql`), press **Run**, and confirm. It deletes everything recorded in Papa's circle and adds a fresh made-up week that ends now. It touches no other circle.
4. Refresh all three tabs. As Sarah, press **Papa's day**, then **Write today's summary**, then **This week** and **Write this week's summary**. If a summary only quotes the notes, wait a minute and press **Update summary**.
5. Close the panel, and leave Sarah's tab on Home. Her circle should show **5 gaps left to close**.
6. In Meena's tab, press **Write a note**, then **Speak** once and allow the microphone. Say a test line, check it, then clear the box without saving. Allow it in Sarah's tab too if you will use the memory book.
7. Still as Sarah, choose the language you will show in the menu at the top of the page. Open **Papa's day**, **This week** (the button is in that language now) and wait for the translation, so it is saved. Then choose **English**. Press **Listen** to see whether your laptop has a voice for it.
8. Set the browser zoom so the whole circle and the coloured tiles beside it fit on the screen. Turn off notifications.
9. Practise the hold: press **Hold to finish**, and let go early. Nothing is saved until the piece is full.

Reset on the day of the demo, not the day before, so that "today" is right.

## 3 minutes

| Time | Show | Do |
| --- | --- | --- |
| 0:00 | Slide 1, CareCircle | Speak |
| 0:15 | Slide 2, the questions | Speak |
| 0:45 | Slide 3, one circle | Speak |
| 1:05 | Slide 4, Papa's week, live | Switch to the browser |
| 1:10 | **Meena's tab** | Press **Write a note**, then **Speak**, and say the note below (or type it). Check it, press **Add update**. The panel closes and her piece joins the circle |
| 1:30 | **Rahul's tab** | Slide around the circle to **Find last month's reports**. Press and hold until it fills with his colour |
| 1:40 | **Sarah's tab** | Refresh. Their two pieces are in the circle: pause here. Slide slowly over the thin ones, the overdue bill and the visit nobody is going to. Then press **Papa's day** and **Update summary** |
| 2:00 | Sarah, same panel, **This week** | Point at **Worth reading in full**. Tap a line to open the original note. Then close the panel, choose the language you prepared in the menu at the top (the whole app changes), and open the same panel again |
| 2:20 | Slide 5, CarePulse | Speak |
| 2:45 | Slides 6 to 11 | Click straight past them: they are for questions, or for a longer slot |
| 2:47 | Slide 12, close | Speak, and leave it up during questions: it has the live link and a code to scan |

Meena's note, ready to paste:

> Looked through the old photo album together. He smiled and named everyone in it.

What to say during the demo:

- **Meena:** "Meena is with Papa today. She writes one line, in her own words."
- **Rahul:** "Rahul found the reports for Saturday's check-up. He holds it until it fills, and everyone knows." (Say the day shown on the screen.)
- **Sarah:** "Sarah hasn't called anyone. In one look she can see who helped today, and the gaps that still need someone."
- **The circle:** "Everything Papa needs today is a gap in this circle. When someone does their part, it closes in their colour."
- **Why a circle:** "It is never a score, and never about Papa's health. It shows what the family still has to do, together."
- **While the summary updates:** "The AI reads only the family's notes. It repeats what people saw, and leaves the judgement to them."
- **Speaking the note:** "Her hands are busy and she is happier speaking. She checks the words before anyone sees them."
- **Changing language:** "The AI writes and is checked in English first. Only lines that pass are translated."
- **This week:** "A tired evening and a half-eaten lunch, on different days. Easy to miss apart."

## 5 minutes

- After Rahul's piece closes, open **Visits** in his tab, edit **Physiotherapy session**, and choose him to go along. When Sarah refreshes, that gap is gone. (30 seconds)
- Press **Show Papa**. "This is the only screen Papa sees. Every colour is someone who is there for him, and to him the circle is always whole." Then point at the day's question: "One question a day, and his answers become his memory book." (30 seconds)
- After slide 5, show slide 6, the features. Later show slide 9, How it works, and slide 10, Tech stack. (45 seconds)
- Stop on slide 11, What we would add next. (15 seconds)

## If something goes wrong

- **The summary is slow:** in tests it took 3 to 9 seconds, and sometimes over 20. Keep talking and move to **This week**, which you wrote beforehand. Never update the weekly summary on stage.
- **The AI doesn't answer:** the earlier summary stays on screen. Say so, it is a feature.
- **Speak doesn't work, or gets words wrong:** type the note. It needs the internet, a microphone and a fairly quiet room.
- **A translation fails:** the English stays on screen. Press the translate button under the summary in a minute.
- **No internet, or a page won't load:** play the backup video, or talk through the screenshots on slides 7 and 8.

## Record the backup video

1. Do steps 1 to 9 above.
2. Press **Windows + Shift + R**, select the browser area, and press **Start**.
3. Do the demo from 1:10 to 2:20, slowly, without speaking.
4. Stop and save it to your laptop, not only online. Watch it once all the way through.
5. Reset the demo again.

## Likely questions

- **Is this medical advice?** No. It repeats what the family wrote, and a filter drops lines with medical wording. No filter is perfect, so every line links to the original note.
- **Is the data private?** Only members of a circle can read its records, and automated tests check that. The journal text, first names and roles go to Google's Gemini to write the summary. The free plan is used with made-up data only. Real families need the paid plan and a clear explanation first.
- **Where does the voice go?** Chrome's own speech service turns it into text. CareCircle saves only the text, after the person checks it.
- **Are the translations right?** Summaries are translated by AI, the screen says so, and the English is one tap away. The app's own words are a first draft too. (Have a fluent speaker check any language you show.)
- **Does the AI read the memory book?** No.
- **Why not a WhatsApp group?** A chat is good for talking. It doesn't tell you what is overdue, who is going on Monday, or how the week went.
- **Does the parent need to use it?** No. The family can hold up one large, simple screen for them, with everyone in their circle, a question to talk about and their next visit. It leaves out the journal notes.
- **Has a real family used it?** Not yet. That is the next step.
