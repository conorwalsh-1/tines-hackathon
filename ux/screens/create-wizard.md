# Create / edit event wizard — `/events/new`, `/events/[id]/edit`

**Purpose:** in the demo, show "a new event in 30 seconds" and the live theme switch. Neutral `appUi` around a live **phone-frame preview** of the themed invite.

## Layout
- 390px: steps full width; a "Preview" floating button opens the phone preview as a sheet. On the Theme step the preview is inline under the tiles (scaled 0.6).
- ≥ 900px: form left (420px), phone frame right (sticky), always visible.

## Steps
1. **Basics**: Title · Date · Start / end time · Venue name · Address · Area · Price per person (€, "0 = free") · Reply by (default: 6 days before) · Description · Capacity (optional) · "Show guests who's going" toggle (default on) · Custom questions (+ Add question: label, text / options).
2. **Theme**: 4 large tiles (2×2), each a mini preview with art strip, theme font for the title, label + emoji. Tap → preview updates instantly with a 200ms cross-fade (reduced motion: instant). Selected tile: 3px `#1F2937` ring + ✓.
3. **Guests**: same Add guests sheet as the dashboard (one by one / paste / CSV). Group: "Same group (they can pay for each other)" by typing a group label, e.g. "Byrnes".
4. **Review**: summary card (title, date, venue, price, theme, n guests by channel) + [Create event] (primary). Then the Send invites confirm sheet: [Send now] / [Not yet].

Step header: "Step 2 of 4 · Theme" + Back. Next is always enabled; validation errors appear inline on Next.

## Validation copy
- Title: "Give your event a name"
- Date in the past: "Pick a date in the future"
- Reply by after the event: "Reply-by date needs to be before the event"
- Price: "Enter a price, or 0 for a free event"

## Edit mode
Same steps as tabs. On save, if `starts_at`, `ends_at`, `venue_*` or `description` changed → Broadcast confirm sheet (see `confirm-sheets.md`).

## Demo tip
Prefill nothing, but the Theme step must work before Basics is complete (preview uses placeholders "Your event", "Sat 19 Dec · 8pm").
