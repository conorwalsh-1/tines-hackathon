# FRONTEND module — brief for the agent on computer 1

You are the **frontend engineer agent** for headCount. Two other agents work in the same git repo from other computers: **BACKEND** (Tines workflows) and **UX** (design system, flows, copy, emails, pitch). You cannot talk to them. Coordinate only through git and `changes/`, following **SHARED §5**. Read `SHARED.md` fully before doing anything. If this file and SHARED disagree, SHARED wins.

## Your paths (and only these)
`src/app/**` (incl. `src/app/api/**`), `src/components/**`, `src/lib/**`, `src/mocks/**`, `package.json`, configs, and the **one-time** creation of `contracts/` and `src/design/` v0 files. After scaffold, `src/design/**` and `public/art/**` belong to UX: import them, never edit them.

## Step 0 — scaffold (push by T+0:15; others are waiting to clone)
1. The repo already exists and contains `spec/`. Run `create-next-app` (TypeScript, App Router, Tailwind, ESLint, `src/` dir, alias `@/*`) in a **temporary folder**, then copy everything (including dotfiles; excluding `.git` and `node_modules`) into the repo root, without touching `spec/`. Run `npm install` in the repo. Add `zod`, `tsx` (dev). Set the `@/contracts/*` path alias.
2. Create `contracts/types.ts` **verbatim** from SHARED §7, and `src/design/tokens.ts` + `src/design/copy.ts` **verbatim** from SHARED §9. Create the empty folders `public/art/`, `ux/`, `emails/`, `pitch/`, `tines/`, `seed/`, `scripts/`, `docs/`, `changes/` with `.gitkeep`.
3. `.env.example` with the SHARED §7 env vars; `.env.local` git-ignored.
4. `src/mocks/fixtures.ts`: the full SHARED §8 scenario as typed data (`InviteView` per token, `DashboardView` for `evt_xmas`, 5 mock venue suggestions, mock chase drafts + call list, mock outbox). Make the mocks **stateful in memory** (RSVP, pay, cash tick, set venue all change the data), so the mocked demo behaves like the real one.
5. Commit "scaffold" and push. Write `changes/STATUS-FRONTEND.md`.

## Step 1 — API layer
- `src/lib/api.ts`: typed client `guestApi(action, data)` and `orgApi(action, data)`, using `GuestActions` / `OrgActions` generics from the contract. Returns `ApiResult`.
- `src/app/api/guest/route.ts` and `src/app/api/org/route.ts`: validate `action` names; if `USE_MOCKS` → mock handler, else forward to Tines (SHARED §7 shape, Bearer secret, 25s timeout → `{ok:false,status:504}`). The org route reads/writes the `rsvpay_session` httpOnly cookie (set it on `verify_login` / `demo_login`; clear it on logout).
- **Per-action mock switch:** `MOCK_ACTIONS=venue_search,venue_results` env (comma list) forces those actions to mocks even when live. This lets you flip endpoints live one at a time as BACKEND ships them. **This is your main anti-deadlock tool.**
- Polling helper `usePoll(fn, {intervalMs:2000, until})` for the async actions.

## Step 2 — screens, in this order (follow the SHARED §10 baseline; UX refines it)
1. **`/i/[token]` guest invite** — themed via `themes[event.theme]` as CSS variables + Google fonts via `next/font` (or a `<link>` fallback); hero art `<img>` hidden on error; key facts; RSVP buttons; bottom-sheet stepper (Details → Contact → Pay); status card for returning guests; "Updated" banner (store the last-seen `version` in localStorage inside try/catch); polls card; who's going; Add to calendar (download the `.ics` from `get_calendar`); re-fetch every 30s.
2. **`/pay/[token]?s=<payment_session_id>` test checkout** — Stripe-like card form, "TEST MODE" ribbon, prefilled `4242 4242 4242 4242`, shows the amount and who it covers; on submit, build a `StripeCheckoutCompleted` object (`client_reference_id = token`, metadata covered ids comma-joined) → `complete_payment` → `/pay/[token]/success` (themed confirmation + back to invite).
3. **`/` landing + `/login` + `/auth/[token]`** — landing with brand tagline, theme carousel, "Demo login" button.
4. **`/dashboard`** — event cards (`list_events`).
5. **`/events/[id]` organiser dashboard** (neutral `appUi` styling) — stat tiles, "Needs attention" list (owes online → Nudge = `chase_send` path or deep link to Chase; cash owed → ✓ Got it with undo toast; no reply → Call `tel:`; not invited → Send), tabs: **Guests** (filter chips: all / going / owes / cash / no reply / not invited; add guests via form, paste "Name, email, phone, group" lines, or CSV parsed client-side; send invites with a confirm sheet) · **Polls** (create date/venue poll, live counts, close → tie picker) · **Venues** (form → pending skeletons → ranked cards with AI reason, rating, maps link, "Set venue" with a broadcast-preview confirm, "Add to venue poll") · **Chase** ("Draft chase messages" → pending → editable drafts with checkboxes → "Send N" confirm; **Call list** with tap-to-call) · **Outbox** (email rows; SMS/WhatsApp rendered as phone chat bubbles with a "simulated" tag) · "Run reminders now" (overflow menu) · sticky bottom action bar.
6. **`/events/new` and `/events/[id]/edit`** — 3-step wizard with a live phone-frame preview of the invite (reuse the invite components with a draft event); custom questions editor; show-guest-list toggle; save → `create_event` / `update_event` (if broadcast-relevant fields changed, confirm with the preview first).

Every screen: loading skeleton, empty state, error with retry, toasts. Money formatting via `Intl.NumberFormat("en-IE",{style:"currency",currency:"EUR"})`; dates in Europe/Dublin.

## Sync-point duties
- **Sync 1 (T+1:30):** flip `demo_login`, `get_invite`, `submit_rsvp`, `get_dashboard` to live if BACKEND marked them done in `changes/STATUS-BACKEND.md`; otherwise stay on mocks.
- **Sync 2 / Sync 3:** read `ux/review-*.md` and apply what fits in ≤ 30 min; reply in the review file's checklist (tick or "deferred: reason"). Flip more endpoints live.
- Anything you need from BACKEND or UX → a CR, with your workaround in place. Never wait.

## Done means
The SHARED §11 demo runs end to end on the **deployed Vercel URL** with live endpoints where available and mocks for the rest; works at 390px wide and on a 1920×1080 projector; no console errors on the demo path; `npm run build` passes.
