# Organiser dashboard — `/events/[id]` (Overview)

**Purpose:** the organiser sees who's coming and who owes money, and fixes each problem in one tap. Neutral `appUi` styling; the event's theme shows only as an emoji + 4px top bar in `primary`. Must look good on a projector (centred, max 768px).

## Wireframe (390px)
```
┌─────────────────────────────┐
│ ← Events   headCount    ⋯    │ ⋯ = Run reminders now · Copy invite link · Log out
│ 🎄 Team Christmas Party  Edit│ h1 20px
│ Fri 18 Dec · The Locke Bar  │ muted
│ ┌────────────┐┌───────────┐ │
│ │ Going      ││ Collected │ │ stat tiles, 2 columns
│ │ 4  (+1)    ││ €50       │ │ big number 32px
│ │ 5 people   ││ €75 owed  │ │ second line muted
│ └────────────┘└───────────┘ │
│ ┌────────────┐┌───────────┐ │
│ │ No reply 1 ││ Maybe 1   │ │ smaller tiles, tap → Guests filtered
│ └────────────┘└───────────┘ │
│ Needs attention (4)         │ h2
│ ⏳ Darragh O'Neill           │ row: icon, name, reason, action
│    Owes €25 online  [Nudge] │
│ 💶 Niamh Ryan                │
│    Cash €50      [✓ Got it] │
│ ? Seán Murphy               │
│    No reply       [📞 Call]  │
│ ✉ Oisín Walsh               │
│    Not invited    [Send]    │
│ [Overview|Guests|Polls|Venues|Chase|Outbox] │ scrollable tab bar
├─────────────────────────────┤
│ [+ Guests] [Send] [Chase]   │ sticky bottom bar, 64px, safe-area padding
└─────────────────────────────┘
```
Needs attention order: owes online → cash owed → no reply → not invited → refund due. Max 6 rows, then "See all (n)" → Guests tab filtered.

## Stat tiles
| Tile | Main | Sub |
|---|---|---|
| Going | `stats.yes` (+ plus-ones as "(+1)") | "{headcount} people" |
| Collected | `collected_cents` | "{owed} owed" or "All paid ✓" |
| No reply | `pending` (invited only) | — |
| Maybe | `maybe` | — |
When a payment lands (the demo moment), the Collected number **counts up** over 600ms and the tile flashes `success` border once (reduced motion: instant + border only). Re-fetch the dashboard every 5s while open.

## Row actions
- **Nudge** → Chase tab, that guest preselected.
- **✓ Got it** → instant: row slides out, Collected updates, toast "Niamh marked paid · €50 · Undo" (5s). Undo → `mark_cash_paid paid:false`.
- **📞 Call** → `tel:` link (real `<a>`).
- **Send** → confirm sheet "Send Oisín's invite by email?".

## States
- Loading: tile skeletons + 4 row skeletons.
- Empty guests: tiles at 0, Needs attention → "Add guests to get started" + [+ Add guests].
- All sorted: "✓ All sorted. Everyone has replied and paid."
- Error: card "Couldn't load the dashboard." [Try again]; keep the last good data if a background refresh fails (small "Offline · retrying" pill).

## Projector (≥ 1200px)
Centre column 768px, base font 18px, tiles 4 across in one row, tab bar not scrollable.

## Accessibility
Each row is a list item; action buttons have full labels ("Nudge Darragh O'Neill"). Status icons `aria-hidden`, reason text always present. Toast region `aria-live="polite"`; Undo reachable by keyboard before it disappears (pause the timer on focus/hover).
