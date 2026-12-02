# Guest invite — `/i/[token]`

**Purpose:** a guest understands the event and RSVPs in ≤ 2 taps. Themed by `themes[event.theme]`.

## Wireframe (390px, first visit)
```
┌─────────────────────────────┐
│ [Updated: venue changed  ✕] │ ← only if version increased
│      [theme header art]     │ 390×130, hidden if it fails to load
│ You're invited to           │ kicker · body font · muted
│ Team Christmas Party        │ h1 · heading font · 32px
│ from Demo Organiser         │ muted, 14px
│                             │
│ 📅 Fri 18 Dec · 7:30–11:30pm│ each fact one row, icon + text
│ 📍 The Locke Bar ↗          │ link → maps (venue_maps_url or a maps search)
│    3 George's Quay, Limerick│
│ 💶 €25 per person           │ "Free" if price 0
│ ⏰ Reply by Sat 12 Dec       │
├─────────────────────────────┤
│ Can you make it, Aoife?     │ h2
│ [      I'm in 🎄       ]    │ primary, full width, 56px
│ [  Maybe  ][Can't make it]  │ secondary, half width
├─────────────────────────────┤
│ Festive food, a DJ and …    │ description (max 3 lines + "More")
├─────────────────────────────┤
│ 🗳 Which night works best?   │ poll card (rsvp-sheet.md §Poll)
│ [Thu 17 Dec        1 ▮    ] │
│ [Fri 18 Dec  ✓     2 ▮▮   ] │
│ [Sat 19 Dec        1 ▮    ] │
├─────────────────────────────┤
│ Who's going (4)             │ only if show_guest_list
│ Aoife, Cian, Niamh +1, …    │ first names only, never payment
├─────────────────────────────┤
│ Sent with headCount          │ footer, muted 12px
└─────────────────────────────┘
```
Returning guest: the **status card** replaces the RSVP block and moves directly under the facts (see `guest-status.md`).

## Components
UpdatedBanner · ThemeArt · EventFacts · RsvpButtons · Description · PollCard · GoingList · Footer · RsvpSheet (overlay).

## States
| State | Behaviour |
|---|---|
| Loading | Theme unknown → neutral skeleton (bg `#F7F7F8`), grey blocks for title/facts/buttons. No spinner-only screen |
| Success, first visit | As wireframe |
| Success, returning | Status card instead of buttons |
| Updated | Banner, `secondary` bg on light themes, `surface` on black tie, text colour `text`; "✕" dismiss stores the version |
| Deadline passed | Buttons disabled, note "RSVPs closed on Sat 12 Dec. Message {organiser} to change." |
| Full | "I'm in" disabled, label "Event is full", Maybe/No active |
| Invalid link (404) | Neutral page: 🔗 "This invite link doesn't work." · "Ask the organiser to send it again." · text link "What is headCount?" → `/` |
| Error | Card "We couldn't load your invite." + [Try again] |
| Re-fetch every 30s | Silent. If version changed while open → show the banner, update facts with a 1s highlight (`accent` outline) |

## Microcopy
From `themeCopy[theme]`: kicker, rsvpQuestion, yes/maybe/no. Fact labels: "Reply by {deadline}", "{price} per person", "Free". Going: "Who's going ({n})", plus-one shown as "Niamh +1". "More" / "Less" for description.

## Interactions
- Tap Yes / Maybe → button shows ✓ immediately, sheet opens at step 1 (slide up 250ms; reduced motion: fade).
- Tap Can't make it → saves immediately (no sheet) unless already paid (confirm sheet, see `confirm-sheets.md`). Toast "Thanks for letting {organiser} know".
- Venue line opens Google Maps in a new tab.

## Accessibility
- `h1` = event title. Kicker is a `<p>` above it, not part of the heading.
- Theme art `alt=""` (decorative). Emoji in buttons get the label text, e.g. `aria-label="I'm in"`.
- Christmas heading font (Mountains of Christmas) only at ≥ 28px and only for the title; everything else body font.
- Black tie: gold (`primary`) for buttons only; body text stays `text`.
- Birthday pink (`secondary`) is decoration only — never text, never with white text on top (2.9:1).
