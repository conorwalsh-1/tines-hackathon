# headCount

**Invites that collect the money.** One link per guest to RSVP, pay (or say they'll bring cash) and choose how to be contacted, plus a phone-first dashboard for the organiser. AI writes the chase messages and finds venues. Everything behind the app runs as **Tines** workflows.

Built at the Tines hackathon.

![Guest invite, RSVP sheet, organiser dashboard and venue finder](ux/screenshots/headcount.png)

## What it does

**For guests** (no account, just a personal link)
- A themed invite (Christmas, Black Tie, Wedding, Birthday) with the date, venue and price above the fold
- RSVP in two taps, then optional extras: plus-one, dietary needs, the organiser's own questions
- Pay online on a test checkout, say "I'll bring cash", or pay for others in their group
- Pick email, SMS or WhatsApp for updates. If the venue or time changes, they're told on that channel and see an "Updated" banner
- Vote in date and venue polls, and add the event to their calendar

**For organisers**
- A dashboard of who's going and who's paid, with a "Needs attention" list: nudge, tick off cash (with undo), call, send
- **AI chase:** friendly reminders drafted in the event's tone. The organiser edits and approves before anything is sent. Plus a tap-to-call list
- **AI venue finder:** Google Places search, top 5 ranked with a reason for each. Setting one notifies every guest
- Create an event in a wizard with a live phone preview of the themed invite, then add guests one by one, by pasting a list, or from a CSV
- An Outbox of every message sent, and an hourly scheduler for RSVP nudges, payment nudges, day-before reminders and a daily digest

**Business model:** free for free events · 3% + €0.30 per paid ticket · premium themes · a Pro plan for societies next.

## How it works

```
Browser ──► Next.js app (src/)  ──►  Tines 3B
            /api/guest, /api/org       ├─ headCount API          Guest API · Organiser API · hourly Scheduler
            (mocks when no backend)    │                         storage: one shared volume
                                       └─ headCount Notifications real email · SMS/WhatsApp (simulated)
                                              ↘ Google Places · Claude (AI drafts and ranking) · Stripe (built, switched off)
```

- The **front end** is a thin Next.js app (App Router, TypeScript, Tailwind). Browsers only call `/api/guest` and `/api/org`, which forward `{ action, data }` to Tines.
- The **contract** between them is `contracts/types.ts`: 6 guest actions and 20 organiser actions, each returning `{ ok, data }` or `{ ok: false, error, status }`.
- The **backend** is code steps on Tines 3B (`tines/lib/*.ts`, deployed into `space/`). Diagram: [docs/architecture.md](docs/architecture.md). Details: [tines/README.md](tines/README.md).
- **What's simulated:** the checkout is a Stripe-shaped test page (the real Stripe call is in the workflow, switched off), and SMS/WhatsApp are Twilio-shaped and shown in the Outbox. Email is real once a Resend key is set.

## Run it locally

You need Node.js 20+. With no backend configured, the app runs on **built-in demo data** that behaves like the real thing: payments, cash ticks and venue changes all update it.

```bash
npm install
npm run build && npm start
```

Then open:

| Who | URL |
|---|---|
| Organiser | http://localhost:3000 → **Try the demo** |
| Guest who owes €25 | http://localhost:3000/i/tok_darragh |
| Guest not invited yet | http://localhost:3000/i/tok_oisin |
| Guest paying cash, +1 | http://localhost:3000/i/tok_niamh |
| Guest who hasn't replied | http://localhost:3000/i/tok_sean |

Restart the server to reset the demo data. `npm run dev` also works for development, but use a production build to demo (the dev badge covers buttons).

### Connect to Tines

Copy `.env.example` to `.env.local` and fill in the route URLs. The backend team shares them in person, never in git.

| Variable | Purpose |
|---|---|
| `TINES_GUEST_API_URL`, `TINES_ORG_API_URL` | 3B route URLs for the two APIs |
| `TINES_GUEST_API_SECRET`, `TINES_ORG_API_SECRET` | Optional Bearer secret |
| `APP_URL` | Public URL of the app, used in message links |
| `USE_MOCKS` | `true` forces demo data |
| `MOCK_ACTIONS` | Comma list of actions to keep on demo data while the rest are live, e.g. `venue_search,venue_results` |

### Backend

```bash
scripts/sync-lib.sh                        # copy tines/lib into the workflow steps
PORT=8787 bun scripts/local-3b.ts          # run the workflows locally
npx tsx scripts/contract-test.ts --reset   # check every action against the contract
scripts/space.sh push main --live          # deploy to Tines 3B (also builds the web app into the push)
```

On 3B, the web app is served as a static export from the `headCount API` workflow under `/app`. See [tines/GO-LIVE.md](tines/GO-LIVE.md).

## Repository layout

| Path | What's in it | Owner |
|---|---|---|
| `src/app`, `src/components`, `src/lib`, `src/mocks` | Next.js app, API proxy, stateful demo data | Frontend |
| `src/design` | Design tokens (4 themes + organiser UI) and theme copy | UX |
| `contracts/types.ts` | The frozen API contract | Shared |
| `tines/`, `space/`, `scripts/`, `seed/`, `docs/` | Tines 3B workflows, deploy and test scripts, seed data, architecture | Backend |
| `public/art` | Original SVG theme art (PNG copies for email) | UX |
| `emails/` | Themed email + SMS templates for every message type (`python3 emails/_build.py` regenerates them) | UX |
| `ux/` | User flows, screen specs, UI copy, contrast audit, design reviews | UX |
| `pitch/` | Slide deck (`slides.html`), demo script, judge Q&A, fallback videos | UX |
| `spec/`, `changes/` | The build spec, and change requests + status between the three modules | Everyone |

## Demo

Open `pitch/slides.html` in a browser (F for fullscreen, arrow keys to move). The ~3-minute live demo, with a fallback for every step, is in [pitch/demo-script.md](pitch/demo-script.md).

## Accessibility

All text meets WCAG AA contrast in every theme, tap targets are at least 44px, status is always shown as an icon plus a word (never colour alone), focus is visible, and `prefers-reduced-motion` is respected. Audit: [ux/tokens-audit.md](ux/tokens-audit.md).

## Team

Built by three people, each pairing with an AI agent: frontend, backend (Tines) and UX. The agents coordinated only through git: see `spec/SHARED.md` for the protocol, and `changes/` for the change requests and status updates.

The setup script (`scripts/setup.sh`) installs the tools and the git hooks the team used.
