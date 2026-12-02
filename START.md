# Start here (all three of you)

```bash
git clone -b integration https://github.com/conorwalsh-1/tines-hackathon && cd tines-hackathon
scripts/setup.sh   # sets your git identity (commits show as you, never Claude)
```

Start Claude Code in the repo and say: **"do frontend" / "do backend" / "do ux". Work on the `integration` branch, never `main`.**

## FRONTEND (start now)
Scaffold, `contracts/`, `src/design/` v0 and mocks pushed by **T+0:15** (the others wait on it). Then the invite page and test checkout, on mocks. Set up Vercel early.

## BACKEND
The spec assumes classic Tines (Records, Send to Story, 6 stories). Our tenant is **3B**: code workflows (Bun steps with `api` routes), volumes for storage, max **3 live workflows**. Tell the agent:

> We're on Tines 3B, not classic Tines. Build the contract as 3B workflows: each story is a code step with an `api` route, storage is a volume like the example in `space/`. Merge the 6 stories into 3 workflows: (1) Guest API, (2) Organiser API with venue finder, chase and scheduler, (3) notifications. Write the code into `space/`; push it with `scripts/space.sh`.

First 30 min: prove the Vercel app can call a 3B route (route auth = external ID). Share URLs and secrets in person, never in git.

## UX (start now)
Flows and screen specs, then tokens, art, email templates, pitch. The UX person owns the pitch and presents; rehearse from ~T+2:30.

## Team
- Project tenant: a fresh Explore tenant, model Terra on low effort, $10 spend limit.
- Syncs at T+1:30, T+2:30, T+3:30: pull, read `changes/`, push, update `changes/STATUS-<MODULE>.md`.
- Feature freeze T+4:00, then rehearse twice on the projector.
- If short on time, cut polls first. Never cut: themed invite, RSVP, pay, dashboard flip, cash tick, chase, venue broadcast.
