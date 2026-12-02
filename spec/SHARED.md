# headCount — SHARED SPEC (identical on all 3 computers)

> **How to use:** these files live in the repo under `spec/`. Each computer runs one agent. Start it with: *"Read `spec/SHARED.md` and `spec/<MODULE>.md` and follow them. You are the <MODULE> agent."* (or paste **this file + that computer's module file** (`FRONTEND.md`, `BACKEND.md` or `UX.md`) into the agent as its brief). This file is the single source of truth. If a module file seems to disagree with it, this file wins.
>
> Product name: **headCount**. It lives once in `src/design/tokens.ts` (`brand.name`). Lowercase `rsvpay` in technical IDs (cookie `rsvpay_session`, `@rsvpay.test` emails, ICS UIDs) is unchanged on purpose: those are part of the frozen contract.

---

## 1. Product in one paragraph

An organiser creates a private event (Christmas party, black tie, wedding, birthday), picks a theme and sends invites. Each guest gets a personal, themed invite link where they **RSVP, vote in polls, pay (or say they'll bring cash), and choose how to be contacted** (email / SMS / WhatsApp). Details update live if the venue or time changes, and guests are notified on their channel. The organiser has a **phone-first dashboard** of who's coming and who's paid, a one-click **AI-drafted chase** for money owed, a **call list**, and an **AI venue finder**. **Tines 3B workflows** do all of this behind the scenes.

**Judges score:** business viability · clear use of workflows · good tech foundation · pitch. **Business model:** free for free events; **3% + €0.30 per paid ticket**; premium themes. Next: a Pro plan for societies/clubs, and Stripe Connect payouts.

**Time:** a few hours (plan assumes ~5h). Keep everything simple.

## 2. Locked decisions (do not reopen)

| Area | Decision |
|---|---|
| Data | **Tines Records only.** No other database |
| Front end | Thin **Next.js** (App Router, TypeScript, Tailwind) on Vercel. Browsers call our `/api/*` routes; those forward to Tines. Browsers never call Tines directly |
| Payments | **Test checkout page** in our app (Stripe-style, "TEST MODE" ribbon). The Tines workflow accepts a Stripe-shaped `checkout.session.completed` event, and contains a disabled Stripe API action to show the production path |
| Pricing | One fixed price per guest; a plus-one doubles it; €0 = free event (no payment UI) |
| Cash | Guest can choose "I'll pay cash"; organiser ticks it off; cash owers appear on the call list |
| Pay for others | A guest can pay for anyone in their **group** (e.g. a couple) |
| Channels | Guest picks email / SMS / WhatsApp. **Email is real** (Tines Send Email). **SMS/WhatsApp are simulated**: Twilio-shaped payload, logged, shown in the Outbox as phone bubbles |
| Default / fallback | First invite: email (or SMS if there's only a phone). Any failure → email |
| Reminders | RSVP nudge (deadline < 48h) · payment nudge (max once per 48h) · day-before reminder · organiser daily digest · a "Run reminders now" button for the demo |
| Organiser alerts | Dashboard only (plus the digest) |
| Polls | Date + venue polls; guests can vote for several options; the organiser closes the poll and picks on a tie; the winner updates the event and triggers a broadcast |
| Venue finder | Google Places (New) Text Search, then the Tines AI Agent ranks the top 5 with reasons |
| Chasing | AI drafts → organiser edits/approves → send. Call list = name, `tel:` link, amount owed, reason |
| Themes | Christmas, Black Tie, Wedding, Birthday — colours, fonts, original SVG art, tone — on invite pages and emails |
| Invite form | RSVP, plus-one (+ name), dietary, organiser's custom questions, contact preference + consent, pay online / cash, pay for group |
| Auth | Guests: token link, no account. Organiser: magic link via Tines email, plus a "Demo login" button |
| Refunds | Out of scope; a paid guest who switches to "no" → `refund_due` flag |
| Visibility | Per-event toggle: guests see the first names of who's going. Payment status is never shown to other guests |
| Language | English only |
| Dashboard | Phone-first, and must also look good on a projector (centred, max width ~768px) |

## 3. Architecture

```
Browser ──► Next.js /api/guest  /api/org  (holds the Tines secrets; mock switch)
                    │ POST {action, data, session_token?}
                    ▼  Authorization: Bearer <webhook secret>
Tines 3B ── Story A Guest API (sync) ─┐
         ── Story B Organiser API (sync)├─► Records (the database)
         ── Story C Notification Router ┤   Send Email (real), Twilio-shaped SMS/WA (simulated)
         ── Story D Scheduler (hourly)  ┤   Google Places, AI Agent, Stripe (disabled)
         ── Story E Venue Finder (async)┤
         ── Story F Chase Drafter (async)┘
```

- Stories A and B have **"Enable webhook API responses"** on. Each route ends in an Exit action, and the webhook returns that Exit's output if it's reached **within 30s**.
- Anything slow (venue search, AI chase drafts) is **async**: start → `{status:"pending"}` → the web app polls a read action every 2s.
- Tines always returns HTTP 200 with an `ApiResult` body (section 7). The Next.js proxy maps `status` onto the HTTP response.

## 4. Repo layout and ownership

One git repo, one `main` branch. **Every path has exactly one owner. Never edit a path you don't own.** Different paths mean no merge conflicts.

| Path | Owner | Notes |
|---|---|---|
| `spec/**` (`SHARED.md`, `FRONTEND.md`, `BACKEND.md`, `UX.md`) | humans | Already committed before kickoff. Agents read them and never edit them |
| `contracts/**` | **frozen** | Created at scaffold from §7 verbatim. Changed only by an accepted CR (§5), applied by the requester |
| `changes/**` | everyone | One file per change request. Never edit someone else's CR file except its `Status:` line, if you're its addressee |
| `src/app/**` (incl. `src/app/api/**`), `src/components/**`, `src/lib/**`, `src/mocks/**`, `package.json`, configs | **FRONTEND** | |
| `src/design/**` (`tokens.ts`, `themes.ts`, `copy.ts`) | **UX** | FRONTEND creates the v0 files from §9 verbatim at scaffold, then hands them over to UX. FRONTEND imports them and never edits them |
| `public/art/**` | **UX** | Original SVG theme art. May not exist yet — the UI must hide missing images |
| `ux/**` | **UX** | Flows, screen specs, review notes for FRONTEND |
| `emails/**` | **UX** | Themed email HTML + SMS text templates. BACKEND copies them into Tines |
| `pitch/**` | **UX** | Slide outline, demo script, Q&A |
| `tines/**` | **BACKEND** | Build sheets for each Tines story |
| `seed/**` | **BACKEND** | Seed data matching §8 exactly |
| `scripts/**` | **BACKEND** | `contract-test.ts` (runs with `npx tsx`) |
| `docs/**` | **BACKEND** | Architecture diagram/notes for the pitch |

Dependencies: only FRONTEND edits `package.json`. The scaffold includes `zod` and `tsx` (dev) so BACKEND can use them. UX files are plain TS/SVG/HTML/Markdown and need no new dependencies.

## 5. No-deadlock protocol

The agents are on different computers and **cannot talk to each other**. Git and the humans are the only channels.

1. **Never wait.** If you need something another module hasn't delivered, build against the contract and the §8 fixtures (mock it, stub it, use the v0 file) and keep going. Waiting is a bug.
2. **The contract is frozen at kickoff** (§7). Any module may make an **additive** change: a new optional field, or a new action. Write a CR and apply the change to `contracts/` in the same commit. Consumers must tolerate fields they don't know and missing optional fields. **Breaking changes** (rename, remove, change a type) are not allowed unless all three humans agree at a sync point.
3. **Change requests** are one file each: `changes/CR-<FROM>-<n>.md` (e.g. `CR-FE-03.md`):
   ```
   # CR-FE-03 — <title>
   From: FRONTEND   To: BACKEND   Type: additive | breaking | request
   Status: open        (addressee edits to: accepted | done | rejected — reason)
   Need: <what and why>
   Contract change: <exact diff to contracts/types.ts, or "none">
   Workaround in place: <how you're unblocked meanwhile>
   ```
4. **Sync points** (§6): `git pull --rebase` → read every `changes/` file addressed to you → act on it or reply on its Status line → commit → push. Also pull/push whenever you finish a task. Commit small, and only within your own paths.
5. **If a CR is unanswered by the next sync point**, keep your workaround. The feature ships with its stub or is cut. Nobody blocks.
6. **IDs, tokens and seed data in §8 are identical everywhere** (mocks, seed, demo). Don't invent different ones.
7. **Secrets never go in git.** The BACKEND human shares the Tines webhook URLs and secrets privately; everyone puts them in `.env.local`. With no `.env.local`, the app runs on mocks.
8. Each agent ends each sync point with a 3-line status in `changes/STATUS-<MODULE>.md` (overwrite your own file): done / doing next / blocked-and-workaround.

## 6. Timeline (T = kickoff)

| Time | All | FRONTEND | BACKEND | UX |
|---|---|---|---|---|
| T+0:00 | Humans paste their briefs | Scaffold the repo + `contracts/` + v0 `src/design/` + mocks → **push by T+0:15** | Create Record types in Tines; start build sheets (works locally until the repo exists) | Start flows/screens in `ux/` (works locally until the repo exists) |
| T+0:15 | BACKEND and UX clone, move their work in, push | Build the invite page + test checkout | Build Story C + Story A | Screen specs for guest invite + dashboard |
| **T+1:30 Sync 1** | Pull/push/CRs | Live: `demo_login`, `get_invite`, `submit_rsvp`, `get_dashboard` | Those routes live; URLs shared | Tokens v1, art, invite email templates pushed |
| **T+2:30 Sync 2** | | Apply UX review 1; payments, cash, edit event, send invites live | Payments, cash, update + broadcast, send_invites, scheduler | Review 1 delivered (`ux/review-1.md`); pitch draft |
| **T+3:30 Sync 3** | | Chase, outbox, venues, polls | Stories E, F + polls | Review 2; slides; demo script final |
| **T+4:00** | **Feature freeze.** Bug fixes and polish only | | | |
| T+4:00–5:00 | Full rehearsal ×2 on the deployed URL + projector | | | |

**Cut order if behind:** polls → venue finder → magic link (keep demo login) → digest → custom questions.
**Never cut:** themed invite, RSVP, test payment → dashboard updates, cash tick, venue-change broadcast, chase drafts + call list.

## 7. Contract (create `contracts/types.ts` verbatim — FROZEN v1)

```ts
// contracts/types.ts — FROZEN v1. Additive changes only, via a CR (SHARED §5).
export type ISODate = string; // ISO 8601 UTC, e.g. "2026-12-18T19:30:00Z"
export type Theme = "christmas" | "black_tie" | "wedding" | "birthday";
export type Rsvp = "pending" | "yes" | "no" | "maybe";
export type Channel = "email" | "sms" | "whatsapp";
export type PaymentMethod = "online" | "cash" | "none";
export type PaymentStatus = "unpaid" | "paid_online" | "paid_cash" | "refund_due" | "not_required";
export type MessageType =
  | "invite" | "rsvp_confirm" | "payment_receipt" | "rsvp_nudge" | "payment_nudge"
  | "event_reminder" | "event_update" | "poll_open" | "poll_result" | "chase"
  | "organiser_digest" | "magic_link";
export type MessageStatus = "sent" | "simulated" | "failed" | "draft" | "approved";
export type Budget = "€" | "€€" | "€€€" | "€€€€";

export interface CustomQuestion { id: string; label: string; type: "text" | "select"; options?: string[] }

export interface Event {
  event_id: string; organiser_id: string; title: string; theme: Theme; description: string;
  starts_at: ISODate; ends_at: ISODate | null;
  venue_name: string; venue_address: string; venue_maps_url: string | null; area: string;
  price_cents: number; currency: "EUR"; capacity: number | null; rsvp_deadline: ISODate;
  status: "draft" | "sent" | "closed"; show_guest_list: boolean;
  custom_questions: CustomQuestion[]; version: number; updated_at: ISODate;
}

export interface Guest {
  guest_id: string; event_id: string; token: string; group_id: string | null;
  name: string; email: string | null; phone: string | null;
  rsvp: Rsvp; plus_one: boolean; plus_one_name: string | null; dietary: string | null;
  answers: Record<string, string>;
  preferred_channel: Channel; channel_consent: boolean;
  payment_method: PaymentMethod; payment_status: PaymentStatus; amount_due_cents: number;
  paid_by_guest_id: string | null;
  invited_at: ISODate | null; responded_at: ISODate | null; last_nudged_at: ISODate | null;
}

export interface PollOption { option_id: string; label: string; value: string } // date poll: ISODate; venue poll: suggestion_id
export interface Poll {
  poll_id: string; event_id: string; type: "date" | "venue"; question: string;
  options: PollOption[]; closes_at: ISODate | null; status: "open" | "closed";
  winner_option_id: string | null; counts: Record<string, number>; my_votes?: string[];
}

export interface VenueSuggestion {
  suggestion_id: string; event_id: string; search_id: string; place_id: string;
  name: string; address: string; rating: number | null; rating_count: number | null;
  price_level: string | null; maps_url: string; ai_reason: string; rank: number;
}

export interface Message {
  message_id: string; event_id: string; guest_id: string; // "organiser" for organiser messages
  guest_name?: string; channel: Channel; type: MessageType;
  subject: string | null; body: string; status: MessageStatus;
  fallback_of: string | null; created_at: ISODate;
}

export interface Stats {
  invited: number; not_invited: number; yes: number; no: number; maybe: number; pending: number;
  headcount: number; // yes + their plus-ones
  paid_online: number; paid_cash: number; owed_cents: number; collected_cents: number; refund_due: number;
}

export interface CallListEntry {
  guest_id: string; name: string; phone: string; tel_link: string;
  amount_owed_cents: number; reason: "unpaid_online" | "cash_owed" | "no_reply";
}

export interface Organiser { organiser_id: string; name: string; email: string }
export interface GroupMember { guest_id: string; name: string; payment_status: PaymentStatus; amount_due_cents: number }

export interface InviteView {
  event: Omit<Event, "organiser_id">; organiser_name: string;
  guest: Guest; group: GroupMember[]; polls: Poll[];
  going: string[] | null; // first names; null if show_guest_list is false
}
export interface DashboardView { event: Event; stats: Stats; guests: Guest[]; polls: Poll[]; recent_messages: Message[] }
export interface EventSummary { event_id: string; title: string; theme: Theme; starts_at: ISODate; status: Event["status"]; stats: Stats }

export interface StripeCheckoutCompleted {
  type: "checkout.session.completed";
  data: { object: { id: string; client_reference_id: string; amount_total: number; currency: "eur";
    metadata: { covered_guest_ids: string } } }; // comma-separated (Stripe metadata values are strings)
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string; status: number };

type EventInput = Omit<Event, "event_id" | "organiser_id" | "status" | "version" | "updated_at">;

export interface GuestActions {
  get_invite:       { in: { token: string }; out: InviteView };
  submit_rsvp:      { in: { token: string; rsvp: Exclude<Rsvp, "pending">; plus_one: boolean; plus_one_name: string | null;
                            dietary: string | null; answers: Record<string, string>; preferred_channel: Channel;
                            channel_consent: boolean; payment_method: PaymentMethod };
                      out: { guest: Guest } };
  cast_vote:        { in: { token: string; poll_id: string; option_ids: string[] }; out: { poll: Poll } };
  start_payment:    { in: { token: string; cover_guest_ids: string[] };
                      out: { payment_session_id: string; amount_cents: number; covers: { guest_id: string; name: string }[]; pay_url: string } };
  complete_payment: { in: { token: string; payment_session_id: string; event: StripeCheckoutCompleted };
                      out: { payment_id: string; covered_guest_ids: string[] } };
  get_calendar:     { in: { token: string }; out: { ics: string; filename: string } };
}

export interface OrgActions {
  request_login:     { in: { email: string }; out: { sent: true } };
  verify_login:      { in: { token: string }; out: { session_token: string; organiser: Organiser } };
  demo_login:        { in: Record<string, never>; out: { session_token: string; organiser: Organiser } };
  list_events:       { in: Record<string, never>; out: { events: EventSummary[] } };
  create_event:      { in: EventInput; out: { event: Event } };
  update_event:      { in: Partial<EventInput> & { event_id: string }; out: { event: Event; broadcast: boolean } };
  add_guests:        { in: { event_id: string; guests: { name: string; email: string | null; phone: string | null; group?: string }[] };
                       out: { added: Guest[]; skipped_duplicates: string[]; invalid: { row: number; reason: string }[] } };
  send_invites:      { in: { event_id: string; guest_ids?: string[] }; out: { queued: number } };
  get_dashboard:     { in: { event_id: string }; out: DashboardView };
  mark_cash_paid:    { in: { guest_id: string; paid: boolean }; out: { guest: Guest } };
  create_poll:       { in: { event_id: string; type: Poll["type"]; question: string; options: { label: string; value: string }[]; closes_at: ISODate | null };
                       out: { poll: Poll } };
  close_poll:        { in: { poll_id: string; winner_option_id?: string }; out: { poll: Poll; tie: string[] | null; event?: Event } };
  venue_search:      { in: { event_id: string; area: string; headcount: number; budget: Budget; notes?: string };
                       out: { search_id: string; status: "pending" } };
  venue_results:     { in: { search_id: string }; out: { status: "pending" | "done" | "failed"; suggestions: VenueSuggestion[] } };
  set_venue:         { in: { event_id: string; suggestion_id: string }; out: { event: Event; broadcast: boolean } };
  chase_drafts:      { in: { event_id: string }; out: { batch_id: string; status: "pending" } };
  chase_list:        { in: { event_id: string; batch_id?: string };
                       out: { status: "pending" | "done"; drafts: Message[]; call_list: CallListEntry[] } };
  chase_send:        { in: { message_ids: string[]; edits: Record<string, string> }; out: { sent: number } };
  get_outbox:        { in: { event_id: string }; out: { messages: Message[] } };
  run_scheduler_now: { in: Record<string, never>; out: { nudges: number; reminders: number; digests: number } };
}
```

**HTTP shapes**
- Browser → `POST /api/guest` `{ action, data }` and `POST /api/org` `{ action, data }`. The organiser session lives in the httpOnly cookie `rsvpay_session`. The `verify_login` and `demo_login` responses set it.
- Next.js → Tines: `POST $TINES_GUEST_API_URL` or `$TINES_ORG_API_URL`, header `Authorization: Bearer $TINES_*_SECRET`, body `{ action, data, session_token? }`.
- Tines → Next.js: HTTP 200, body `ApiResult<out>`. **JSON text fields stored in Records must be parsed before returning** (arrays and objects, not strings).
- Error `status`: 400 bad input · 401 no/expired session · 404 unknown token/id · 409 conflict (e.g. already paid) · 500.
- Env vars: `TINES_GUEST_API_URL`, `TINES_GUEST_API_SECRET`, `TINES_ORG_API_URL`, `TINES_ORG_API_SECRET`, `APP_URL`, `USE_MOCKS` (`true` if any URL is missing).

**Business rules (everyone implements or assumes the same):**
- `amount_due_cents = price_cents × (plus_one ? 2 : 1)`. If price is 0 → `payment_status = "not_required"`.
- A guest choosing `rsvp=no` after paying → `refund_due`. Choosing `no` or `maybe` doesn't require payment.
- `payment_method=cash` keeps `payment_status=unpaid` until the organiser ticks it → `paid_cash`.
- `start_payment` may cover only unpaid guests in the payer's `group_id` (plus the payer).
- Changing `starts_at`, `ends_at`, `venue_*` or `description` bumps `version` and broadcasts `event_update` to yes/maybe guests.
- Message channel = `preferred_channel` if `channel_consent`, else email; no email address → SMS (simulated); failure → email.

## 8. Fixture and seed scenario (identical in mocks, seed and demo)

- Organiser: `org_demo` · "Demo Organiser" · `demo@rsvpay.test` · demo session token `sess_demo`
- Event `evt_xmas` · "Team Christmas Party" · `christmas` · "Festive food, a DJ and questionable jumpers." · starts `2026-12-18T19:30:00Z`, ends `2026-12-18T23:30:00Z` · venue "The Locke Bar", "3 George's Quay, Limerick", `venue_maps_url` null · area "Limerick" · `price_cents` 2500 · capacity 40 · deadline `2026-12-12T23:59:00Z` · status `sent` · `show_guest_list` true · custom question `{id:"q_song", label:"Any song requests?", type:"text"}` · version 1

| guest_id | token | name | group | contact | rsvp | plus_one | method | payment_status | due | other |
|---|---|---|---|---|---|---|---|---|---|---|
| g_aoife | tok_aoife | Aoife Byrne | grp_1 | email | yes | no | online | paid_online | 2500 | paid for g_cian |
| g_cian | tok_cian | Cian Byrne | grp_1 | email | yes | no | online | paid_online | 2500 | paid_by g_aoife |
| g_niamh | tok_niamh | Niamh Ryan | – | whatsapp | yes | yes ("Tom") | cash | unpaid | 5000 | |
| g_sean | tok_sean | Seán Murphy | – | sms (phone only) | pending | no | none | unpaid | 2500 | invited, no reply |
| g_ciara | tok_ciara | Ciara Kelly | – | email | maybe | no | none | unpaid | 2500 | |
| g_darragh | tok_darragh | Darragh O'Neill | – | email | yes | no | online | unpaid | 2500 | dietary "vegetarian" |
| g_oisin | tok_oisin | Oisín Walsh | – | email | pending | no | none | unpaid | 2500 | **not invited yet** (`invited_at` null) |

Emails `<firstname>@rsvpay.test` (the team swaps in real ones for the live demo); phones `+35387000000x`.
Poll `poll_date` (date, open): "Which night works best?" options `opt_17` Thu 17 Dec, `opt_18` Fri 18 Dec, `opt_19` Sat 19 Dec; votes Aoife [opt_18], Cian [opt_18, opt_19], Darragh [opt_17].
Venue suggestions (for mocks, `search_id` `srch_demo`): 5 plausible Limerick venues, with `place_id` values prefixed `mock_`.

## 9. Design v0 (FRONTEND creates these verbatim at scaffold; UX owns them afterwards)

`src/design/tokens.ts`
```ts
export const brand = { name: "headCount", tagline: "Invites that collect the money." };
export type ThemeTokens = {
  label: string; emoji: string; art: string; tone: string;
  colors: { bg: string; surface: string; primary: string; onPrimary: string; secondary: string; accent: string; text: string; muted: string };
  fonts: { heading: string; body: string }; radius: string;
};
export const themes: Record<"christmas" | "black_tie" | "wedding" | "birthday", ThemeTokens> = {
  christmas: { label: "Christmas", emoji: "🎄", art: "/art/christmas.svg", tone: "warm, festive, playful",
    colors: { bg: "#FBF7F0", surface: "#FFFFFF", primary: "#8B1E2D", onPrimary: "#FFFFFF", secondary: "#1F4D3A", accent: "#D4AF37", text: "#1E1E1E", muted: "#5E5E5E" },
    fonts: { heading: "Mountains of Christmas", body: "Lora" }, radius: "16px" },
  black_tie: { label: "Black Tie", emoji: "🥂", art: "/art/black_tie.svg", tone: "formal, elegant, concise",
    colors: { bg: "#0B0B0B", surface: "#161616", primary: "#C9A227", onPrimary: "#0B0B0B", secondary: "#F5F1E8", accent: "#C9A227", text: "#F5F1E8", muted: "#B8B2A6" },
    fonts: { heading: "Playfair Display", body: "Inter" }, radius: "4px" },
  wedding: { label: "Wedding", emoji: "💍", art: "/art/wedding.svg", tone: "romantic, gracious",
    colors: { bg: "#FFFDFB", surface: "#FFFFFF", primary: "#5F7151", onPrimary: "#FFFFFF", secondary: "#F4E1DC", accent: "#A3B18A", text: "#2E2E2E", muted: "#5C5C5C" },
    fonts: { heading: "Cormorant Garamond", body: "Lato" }, radius: "12px" },
  birthday: { label: "Birthday", emoji: "🎉", art: "/art/birthday.svg", tone: "fun, upbeat, emoji-friendly",
    colors: { bg: "#FFF8E7", surface: "#FFFFFF", primary: "#540D6E", onPrimary: "#FFFFFF", secondary: "#FF5DA2", accent: "#FFD23F", text: "#1F1235", muted: "#5B4F66" },
    fonts: { heading: "Fredoka", body: "Nunito" }, radius: "20px" },
};
export const appUi = { // organiser screens: neutral, so each event's theme stands out
  colors: { bg: "#F7F7F8", surface: "#FFFFFF", primary: "#1F2937", onPrimary: "#FFFFFF", success: "#15803D", warning: "#B45309", danger: "#B91C1C", text: "#111827", muted: "#6B7280", border: "#E5E7EB" },
  fonts: { heading: "Inter", body: "Inter" }, radius: "12px",
};
```

`src/design/copy.ts` (theme-specific copy only; general UI strings are FRONTEND's, reviewed by UX)
```ts
import type { Theme } from "@/contracts/types";
export const themeCopy: Record<Theme, { kicker: string; rsvpQuestion: (first: string) => string; yes: string; maybe: string; no: string; paidBadge: string }> = {
  christmas: { kicker: "You're invited to", rsvpQuestion: f => `Can you make it, ${f}?`, yes: "I'm in 🎄", maybe: "Maybe", no: "Can't make it", paidBadge: "Paid ✓" },
  black_tie: { kicker: "The pleasure of your company is requested at", rsvpQuestion: f => `Will you attend, ${f}?`, yes: "Accept", maybe: "Tentative", no: "Regretfully decline", paidBadge: "Paid" },
  wedding:   { kicker: "Please join us for", rsvpQuestion: f => `Will you celebrate with us, ${f}?`, yes: "Joyfully accept", maybe: "Not sure yet", no: "Sadly can't", paidBadge: "Paid ✓" },
  birthday:  { kicker: "You're invited to", rsvpQuestion: f => `You coming, ${f}?`, yes: "I'm in 🎉", maybe: "Maybe", no: "Can't make it", paidBadge: "Paid ✓" },
};
```

**Message template variables** (UX's `emails/` templates and BACKEND's Tines templates use exactly these, as `{{name}}`):
`guest_first_name, organiser_name, event_title, event_date_pretty, event_time_pretty, venue_name, venue_address, maps_url, invite_url, pay_url, amount_pretty, change_summary, calendar_url, deadline_pretty, poll_question, poll_winner, digest_html`.
v0 rule until UX delivers: plain, friendly text with the link on its own line.

## 10. UX baseline (FRONTEND builds this from minute one; UX refines it through `ux/` and `src/design/`)

**Principles:** mobile-first · one primary action per screen · a guest can RSVP in ≤ 2 taps from opening the link · no accounts for guests · money is never awkward (friendly, factual, never guilt) · always show "what happens next" · every action gives instant feedback (optimistic UI + toast) · works for a nervous demo (no dead ends; every error has a retry).

**Guest flow:** open link → themed hero + key facts above the fold (title, date/time, venue ↗ maps, price) → three big RSVP buttons → if Yes/Maybe, a bottom sheet with steps **1 Details** (plus-one + name, dietary, custom questions) → **2 Contact** (email/SMS/WhatsApp chips + consent checkbox for SMS/WhatsApp) → **3 Pay** (only if Yes and price > 0: "Pay now €X" or "I'll bring cash"; checkboxes to also cover group members) → test checkout → **Confirmation** card (status, "Add to calendar", "Change my answer"). A returning guest sees their **status card first** ("You're going · Paid ✓ · Change"). If `version` increased since the last visit → an "Updated: venue changed" banner at the top. Polls appear as a card under the details, with tap-to-toggle options and live counts.

```
┌─────────────────────────────┐
│      [theme header art]     │
│ You're invited to           │
│ Team Christmas Party        │
│ Fri 18 Dec · 7:30–11:30pm   │
│ 📍 The Locke Bar, Limerick ↗ │
│ €25 per person              │
├─────────────────────────────┤
│ Can you make it, Aoife?     │
│ [  I'm in 🎄  ]             │
│ [ Maybe ] [ Can't make it ] │
├─────────────────────────────┤
│ 🗳 Which night works best?   │
│ ○ Thu 17 (1) ● Fri 18 (2) … │
├─────────────────────────────┤
│ Who's going: Aoife, Cian, … │
└─────────────────────────────┘
```

**Organiser flows:** landing → "Demo login" or magic link → event list → **Create event wizard**: 1 Basics (title, date/time, venue/area, price, deadline) → 2 Theme (4 big tiles + a live phone-frame preview) → 3 Guests (add / paste lines / CSV; group couples) → Review → **Send invites** (a confirm sheet shows the count by channel). **Dashboard** opens on "Needs attention".

```
┌─────────────────────────────┐
│ Team Christmas Party ▾  Edit│
│ ┌──────────┐ ┌────────────┐ │
│ │ Going 4  │ │ €50 in     │ │
│ │ +1 plus  │ │ €75 owed   │ │
│ └──────────┘ └────────────┘ │
│ Needs attention (4)         │
│ Darragh · owes €25  [Nudge] │
│ Niamh · cash €50 [✓ Got it] │
│ Seán · no reply     [Call]  │
│ Oisín · not invited [Send]  │
│ [Overview|Guests|Polls|     │
│  Venues|Chase|Outbox]       │
├─────────────────────────────┤
│ [+ Guests] [Send] [Chase]   │ ← sticky action bar
└─────────────────────────────┘
```

**Confirmations required:** send invites ("Send to 1 guest by email?"), event change that broadcasts (shows the message preview + recipient count), chase send (shows the count), closing a poll. **No confirmation:** cash tick (undo toast instead), votes, RSVP changes.

**Accessibility:** WCAG AA contrast for all text (gold and accent colours are decoration only, never body text) · tap targets ≥ 44px · visible focus · form labels (never placeholder-only) · `prefers-reduced-motion` respected · money and status never shown by colour alone (icon + text).

## 11. Demo script (≈3 min) — everyone builds towards this

1. Hook: "Who's ever chased 30 people for €25 over WhatsApp?"
2. Demo login → `evt_xmas` dashboard ("Needs attention"). Create a quick new event to show the wizard + theme preview (switch themes live).
3. Send the invite to Oisín (a teammate's real email) → their phone pings.
4. A teammate opens Darragh's invite on a mirrored phone → pays on the test checkout → the dashboard flips to **Paid**, collected €75.
5. Tick Niamh's cash → undo toast → collected €125.
6. **Chase** → AI drafts → edit one → send. Show the **call list** (tap-to-call Seán).
7. **Venue finder**: "Limerick, 40, €€" → AI top 5 → **Set venue** → confirm the broadcast → invite page banner "Venue changed" → Outbox shows SMS/WhatsApp bubbles.
8. Flash the Tines storyboard: "every arrow is a workflow" → business model → ask.

Be honest in Q&A: test checkout (the Stripe action is already in the workflow), simulated SMS/WhatsApp (Twilio-shaped), real email.
