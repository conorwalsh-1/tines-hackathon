# headCount — user flows

Source of truth: SHARED §10 (baseline), §7 (business rules), §8 (fixtures). This file refines them; it never blocks FRONTEND.
Screen details live in `ux/screens/`. Strings live in `ux/copy.md` and `src/design/copy.ts`.

Names used below: **sheet** = bottom sheet stepper (Details → Contact → Pay). **Status card** = the summary a returning guest sees first.

---

## 1. Guest flow (happy path)

1. Guest taps their link `/i/<token>` (from email / SMS / WhatsApp).
2. **Invite page** loads: theme art, kicker, title, date + time, venue ↗ (maps), price. All above the fold at 390×844.
3. Guest taps **Yes** (theme label, e.g. "I'm in 🎄").
   - Optimistic: the button shows a check, and the sheet slides up at step 1.
4. **Step 1 Details**: plus-one toggle (+ name field when on), dietary, custom questions. All optional. Button "Next".
5. **Step 2 Contact**: chips Email / SMS / WhatsApp (preselected: current `preferred_channel`). Choosing SMS or WhatsApp shows the consent checkbox (required for that channel). Button "Next" (or "Done" if no payment step).
6. `submit_rsvp` is called when step 2 is completed (so the RSVP is saved even if they abandon payment).
7. **Step 3 Pay** (only if Yes **and** `price_cents > 0`): amount, "Pay €25 now" (primary) or "I'll bring cash" (secondary). Group members who are unpaid appear as checkboxes "Also pay for Cian (€25)". The total updates live.
8. "Pay now" → `start_payment` → **test checkout** `/pay/<token>?s=<id>` → "Pay €50" → `complete_payment` → **success page** → "Back to invite".
9. Back on the invite: **status card** "You're going · Paid ✓", "Add to calendar", "Change my answer".

Two taps to RSVP: open link → tap Yes → (sheet steps are all optional; "Skip" goes straight to Done).

```mermaid
flowchart TD
  L[Open /i/token] --> G{get_invite}
  G -- 404 --> X[Invalid link screen]
  G -- error/timeout --> E[Error card + Retry]
  G -- ok --> R{Already responded?}
  R -- yes --> S[Status card first]
  R -- no --> H[Hero + RSVP buttons]
  S -- Change my answer --> H
  H -- Can't make it --> N[submit_rsvp no] --> SN[Status card: Not going]
  H -- Yes / Maybe --> D[Sheet 1 Details] --> C[Sheet 2 Contact]
  C --> SUB[submit_rsvp]
  SUB --> P{rsvp = yes AND price > 0?}
  P -- no --> DONE[Confirmation card]
  P -- yes --> PAY[Sheet 3 Pay]
  PAY -- I'll bring cash --> CASH[submit_rsvp payment_method=cash] --> DONE
  PAY -- Pay now --> SP[start_payment] --> CO[Test checkout] --> CP[complete_payment] --> OK[Success page] --> DONE
```

## 2. Guest edge states

| State | Trigger | What the guest sees | Primary action |
|---|---|---|---|
| Already responded | `guest.rsvp != "pending"` | Status card on top ("You're going · Paid ✓"), hero still visible above | "Change my answer" |
| Changed to "no" after paying | was `paid_online`, picks No | Confirm sheet: "You've already paid €25. If you can't make it, {organiser} will sort out a refund with you." → after: status card "Not going · Refund due" | "Can't make it" (confirm) |
| Free event | `price_cents = 0` | No price line (show "Free"), no Pay step, Contact step's button says "Done" | — |
| Cash chosen | `payment_method = cash`, status unpaid | Status card "You're going · Paying cash (€25)", hint "Hand it to {organiser} on the night, they'll tick you off." Option "Pay online instead" | "Pay online instead" |
| Cash ticked by organiser | `paid_cash` | Status card "You're going · Paid in cash ✓" | — |
| Paying for a group | `group` has unpaid members | Pay step lists them as checkboxes, total updates; success page lists who's covered | "Pay €50" |
| Already paid by someone else | `paid_by_guest_id` set | Status card "You're going · Paid by Aoife ✓" | — |
| Maybe | `rsvp = maybe` | No Pay step. Status card "Maybe · We'll remind you before {deadline}" | "I'm in" |
| Past RSVP deadline | now > `rsvp_deadline` | Banner "RSVPs closed on {date}. Contact {organiser} to change." RSVP buttons disabled, status card read-only | — |
| Poll closed | `poll.status = closed` | Poll card shows the winner highlighted, "Poll closed · Fri 18 Dec won", no toggles | — |
| Invite updated since last visit | `event.version` > stored version | Top banner "Updated: venue changed to X" (from diff of what we know; generic "Details updated" if unknown), dismissible | "Got it" |
| Event full | `capacity` reached (headcount) | Yes button disabled with "Event is full", Maybe/No still work | "Maybe" |
| Invalid / expired link | `get_invite` 404 | Neutral page: "This invite link doesn't work. Ask the organiser to resend it." | — (no dead end: link to `/`) |
| Tines slow | request > 1.5s | Skeletons for the hero; buttons show spinner, stay disabled; after 8s, inline "Still working…" | — |
| Tines down / timeout | 5xx or 504 | Error card "We couldn't load your invite." + Retry. For submits: toast "Didn't save, try again" and the sheet keeps the user's input | "Retry" |
| Payment fails | `complete_payment` error | Checkout shows inline error, card form kept, "Try again". 409 (already paid) → go to success page with "Already paid ✓" | "Try again" |

## 3. Organiser flow

1. **Landing** `/` → "Try the demo" (`demo_login`) or "Log in with email" → `/login` → `request_login` → "Check your email" → magic link `/auth/<token>` → `verify_login` → `/dashboard`.
2. **Event list** `/dashboard`: event cards (theme emoji, title, date, going x / owed €y). "New event".
3. **Create wizard** `/events/new`: 1 Basics → 2 Theme (tiles + live phone preview) → 3 Guests (add / paste / CSV, group) → Review → `create_event` + `add_guests` → **Send invites** confirm sheet ("Send to 6 guests: 4 by email, 1 SMS, 1 WhatsApp?") → `send_invites` → dashboard.
4. **Dashboard** `/events/<id>` opens on **Needs attention**:
   - owes online → **Nudge** (goes to Chase tab with that guest preselected)
   - cash owed → **✓ Got it** (`mark_cash_paid`, undo toast 5s)
   - no reply → **Call** (`tel:`)
   - not invited → **Send** (confirm sheet → `send_invites` with that id)
5. Tabs: Overview · Guests · Polls · Venues · Chase · Outbox. Sticky bar: + Guests · Send · Chase.
6. **Edit event** → if venue/time/description changed → confirm sheet with the change summary preview + recipient count → `update_event` → toast "Update sent to 5 guests".
7. **Venues**: area / headcount / budget → `venue_search` → skeletons (poll `venue_results` 2s) → 5 ranked cards → "Set venue" → broadcast confirm → `set_venue`.
8. **Chase**: "Draft chase messages" → `chase_drafts` → skeletons → editable drafts with checkboxes → "Send 3 messages" confirm → `chase_send`. **Call list** below.
9. **Polls**: create → live counts → "Close poll" confirm → tie? → pick a winner → event updates → broadcast.
10. **Outbox**: every message, newest first; SMS/WhatsApp as phone bubbles tagged "Simulated".

```mermaid
flowchart TD
  LP[Landing] -->|Try the demo| DL[demo_login] --> EL[Event list]
  LP -->|Email| LG[request_login] --> CE[Check your email] --> ML[/auth/token: verify_login/] --> EL
  ML -- expired --> MX[Link expired + Send a new link] --> LG
  EL -->|New event| W1[Basics] --> W2[Theme + preview] --> W3[Guests] --> RV[Review] --> CR[create_event + add_guests] --> SI{Send now?}
  SI -- confirm --> SEND[send_invites] --> DB
  SI -- later --> DB
  EL -->|Open| DB[Dashboard: Needs attention]
  DB --> NU[Nudge → Chase] & CASH[✓ Got it → undo toast] & CALL[Call tel:] & SND[Send invite confirm]
  DB --> TABS[Guests · Polls · Venues · Chase · Outbox]
  TABS --> VF[Venue search → pending → top 5 → Set venue] --> BC[Broadcast confirm] --> UPD[event_update sent]
  TABS --> CH[Draft chase → pending → edit → Send N confirm]
  TABS --> PO[Poll → Close confirm → tie picker] --> BC
  DB -->|Edit| ED[Edit event] -->|broadcast fields changed| BC
```

## 4. Organiser edge states

| State | What they see | Action |
|---|---|---|
| Magic link expired / used | "This login link has expired." | "Send a new link" (email prefilled if known) |
| No events | Empty state: "No events yet. Your first invite takes about two minutes." | "Create an event" |
| No guests yet | Dashboard tiles at 0; Needs attention: "Add guests to get started" | "+ Add guests" |
| Nothing needs attention | "All sorted ✓ Everyone has replied and paid." | — |
| Paste/CSV has bad rows | Inline summary "Added 5 · 1 duplicate skipped · 1 row invalid (row 4: no email or phone)" | "Fix row" |
| Guest has no email | Contact shown as phone; invite will go by SMS (simulated) — shown in the send confirm | — |
| Venue search pending | 5 skeleton cards + "Finding venues in Limerick… (about 20s)" | "Cancel" |
| Venue search failed | "Couldn't reach Google Places." | "Try again" |
| Chase pending | Skeleton drafts + "Writing friendly reminders…" | — |
| Nobody to chase | "Nobody owes anything. Nice." | — |
| Poll tie | Sheet "It's a tie between Fri 18 and Sat 19. Pick the winner." | option buttons |
| Session expired (401) | Toast "Please log in again" → `/login`, return to the same page after | — |
| Tines slow / down | Skeletons; after error: card "Couldn't load. Retry" — never a blank screen | "Retry" |
| Mocks on (`USE_MOCKS`) | Small "Demo data" pill in the header (helps the team, harmless on stage) | — |

## 5. "What happens next" lines (always show one)

- After RSVP yes + paid: "You're all set. We'll send a reminder the day before."
- After RSVP yes + cash: "Bring €25 on the night. {organiser} will tick you off."
- After RSVP maybe: "We'll check in before RSVPs close on {deadline}."
- After RSVP no: "Thanks for letting {organiser} know. You can change this until {deadline}."
- After send invites: "Invites are on their way. Replies show up here live."
- After chase send: "Sent. Payments will tick off here automatically."
- After broadcast: "Guests who are going or maybe have been told."
