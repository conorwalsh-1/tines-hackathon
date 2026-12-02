# headCount demo script (~3 min)

Roles: **P** = presenter (UX person, at the laptop on the projector). **T** = teammate with the "guest" phone (mirrored on screen if possible). **B** = backend person, watches Tines and has the fallback tab ready.
Before going on: reset the seed data (BACKEND `tines/seed.md`), log out, open these tabs in order: landing page, Darragh's invite `/i/tok_darragh` on T's phone, Tines storyboard, the fallback GIF.

**Order changed from SHARED §11.** Chase now comes *before* the payment. In the spec's order, Darragh pays and Niamh's cash is ticked first, so by the Chase step nobody owes anything and the AI shows "Nobody owes anything. Nice." This order also tells a better story: the AI chases Darragh → his phone pings → he pays → the dashboard flips.

| # | Time | Who clicks what | What P says | If it fails |
|---|---|---|---|---|
| 1 | 0:00 | Slide 1 | "Who's ever chased 30 people for €25 over WhatsApp?" (pause, hands up) | — |
| 2 | 0:15 | P: landing → **Try the demo** → `evt_xmas` dashboard | "This is our Christmas party. One screen: who's coming, who's paid, and what needs me. €75 still owed." | Mocks: set `USE_MOCKS=true` and reload; the same data appears |
| 3 | 0:30 | P: **New event** → title → Next → tap all 4 themes | "Making an event takes seconds, and every theme changes the whole invite." | If Next asks for a date/price, fill them in or skip to step 4 |
| 4 | 0:50 | P: Needs attention → Oisín **Send** → confirm | "Oisín hasn't had his invite yet. One tap." T holds up Oisín's phone when the email pings. | Show the Outbox row: "it's in the Outbox" |
| 5 | 1:05 | P: **Chase** tab → ✨ Draft chase messages → add "See you Friday!" to Darragh's draft → **Send 1** → confirm → scroll to the **Call list** | "Darragh's going but hasn't paid. Instead of an awkward message, AI drafts a friendly one in the party's tone. I tweak it and send. Anyone who'd rather a call is on the call list, one tap." | `pitch/fallback/1-chase.mp4` |
| 6 | 1:35 | T: Darragh's phone → opens the reminder link → status card **Pay €25 now** → test checkout → **Pay** → "You're paid up! 🎄" | "Darragh gets it, taps pay, done in ten seconds." | `pitch/fallback/2-guest-pays.mp4` (or the GIF) |
| 7 | 1:50 | P: back to **Overview**: Collected counts up to **€75** | "…and the dashboard updates itself." | Reload. Still nothing: play `3-dashboard-cash-venue-outbox.mp4` |
| 8 | 2:00 | P: Niamh **✓ Got it** → undo toast → leave it | "Niamh paid cash on the night. Tick, with an undo if I slip. €125. All paid." | — |
| 9 | 2:10 | P: **Venues** → Limerick, 40, €€ → Find venues → wait → **Set venue** on #2 → **Save and notify 5** | "Need a bigger room? AI searches Google Places and ranks the top 5 for a party of 40." | Mock results (`MOCK_ACTIONS=venue_search,venue_results`) |
| 10 | 2:35 | T: Niamh's invite shows **"🔔 Updated: the venue is now …"**. P: **Outbox** → WhatsApp bubbles | "Everyone going is told on the channel they chose." | `pitch/fallback/4-guest-sees-update.mp4` |
| 11 | 2:45 | P: Tines workflows tab | "Every arrow here is a workflow. Tines runs the RSVPs, payments, reminders and the AI." | Slide 4 diagram |
| 12 | 2:55 | Slides 5–7 | Business model, what's next, ask | — |

## Fallback videos (`pitch/fallback/`)
Recorded from the production build on mocks, in the order above. Keep them open in a tab, ready to play.
- `1-chase.mp4`: dashboard → AI chase drafts → edit → send → call list (organiser, 1280×800)
- `2-guest-pays.mp4` / `.gif`: Darragh's invite → Pay → test checkout → paid page (phone, 390×844)
- `3-dashboard-cash-venue-outbox.mp4`: €75 → cash tick €125 → venue finder → broadcast → Outbox
- `4-guest-sees-update.mp4`: Niamh's invite with the "Updated: venue" banner

## Rules for the live run
- Demo from the Vercel URL (production build), never `npm run dev`: the dev badge covers buttons.
- Zoom the browser to 125% on the projector. Close every other tab and notification.
- Never type a URL live. Everything is a tab or a button.
- If a step fails, say "here's one we made earlier" and use the fallback. Don't debug on stage.
- Rehearse twice from ~T+2:30 and again after feature freeze, timing each run.
