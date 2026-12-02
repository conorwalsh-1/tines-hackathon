# headCount demo script (~3 min)

Roles: **P** = presenter (UX person, at the laptop on the projector). **T** = teammate with the "guest" phone (mirrored on screen if possible). **B** = backend person, watches Tines and has the fallback tab ready.
Before going on: reset the seed data (BACKEND `tines/seed.md`), log out, open these tabs in order: landing page, Darragh's invite `/i/tok_darragh` on T's phone, Tines storyboard, the fallback GIF.

| # | Time | Who clicks what | What P says | If it fails |
|---|---|---|---|---|
| 1 | 0:00 | Slide 1 | "Who's ever chased 30 people for €25 over WhatsApp?" (pause, hands up) | — |
| 2 | 0:15 | P: landing → **Try the demo** → `evt_xmas` dashboard | "This is our Christmas party. In one screen I can see who's coming, who's paid, and what needs me." | Mocks: set `USE_MOCKS=true` and reload; the same data appears |
| 3 | 0:30 | P: **New event** → type a title → Theme step → tap all 4 themes | "Making a new event takes seconds, and every theme changes the whole invite." | Skip; go back to the dashboard |
| 4 | 0:50 | P: Needs attention → Oisín **Send** → confirm | "Oisín hasn't had his invite yet. One tap." T holds up Oisín's phone when the email pings. | Show the Outbox row instead: "it's in the Outbox" |
| 5 | 1:05 | T: on Darragh's invite → status card "€25 to go" → **Pay €25** → test checkout → **Pay** | "Darragh's going but hasn't paid. He taps pay…" | Pre-recorded GIF of the payment |
| 6 | 1:20 | P: dashboard flips to **Paid**, Collected counts up to €75 | "…and the dashboard updates itself. €75 collected." | Click refresh; if still nothing, mark it with the mock |
| 7 | 1:30 | P: Niamh **✓ Got it** → undo toast → leave it | "Niamh paid cash on the night. Tick. There's an undo if I slip." Collected €125. | — |
| 8 | 1:45 | P: **Chase** tab → Draft chase messages → edit one word → **Send 2** → scroll to **Call list** | "For people who still owe, AI drafts a friendly reminder in the event's tone. I check it and send. For anyone who'd rather a call, there's a call list with tap-to-call." | Mock drafts appear after 2s anyway |
| 9 | 2:15 | P: **Venues** → Limerick, 40, €€ → Find venues → wait → **Set venue** on #2 → confirm | "Need a bigger room? AI searches Google Places and ranks the top 5 for a party of 40." | Mock results (`MOCK_ACTIONS=venue_search,venue_results`) |
| 10 | 2:35 | T: invite shows **"Updated: the venue is now …"** banner. P: **Outbox** → WhatsApp bubbles | "Everyone going is told on the channel they chose." | Show the Outbox only |
| 11 | 2:45 | P: Tines storyboard tab | "Every arrow here is a workflow. Tines runs the RSVPs, payments, reminders and the AI." | Slide 4 diagram |
| 12 | 2:55 | Slides 5–7 | Business model, what's next, ask | — |

## Rules for the live run
- Demo from the Vercel URL (production build), never `npm run dev`: the dev badge covers buttons.
- Zoom the browser to 125% on the projector. Close every other tab and notification.
- Never type a URL live. Everything is a tab or a button.
- If a step fails, say "here's one we made earlier" and use the fallback. Don't debug on stage.
- Rehearse twice from ~T+2:30 and again after feature freeze, timing each run.
