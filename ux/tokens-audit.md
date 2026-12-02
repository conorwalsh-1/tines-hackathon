# Token contrast audit (WCAG AA)

Checked every text/background pair in the SHARED §9 v0 tokens. AA = 4.5:1 body text, 3:1 large text (≥ 24px, or ≥ 19px bold).

| Theme | text/bg | muted/bg | onPrimary/primary | primary on bg (links) | Fails (decoration only) |
|---|---|---|---|---|---|
| christmas | 15.6 | 6.1 | 9.1 | 8.5 | accent gold on bg 2.0 |
| black_tie | 17.5 | 9.3 | 8.1 | 8.1 | — |
| wedding | 13.4 | 6.6 | 5.3 | 5.2 | secondary blush 1.2, accent sage 2.3 |
| birthday | 16.6 | 7.2 | 12.7 | 12.0 | secondary pink 2.7, accent yellow 1.4; **white on pink 2.9** |
| appUi | 16.6 | 4.5 (just passes) | 14.7 | 13.7 | success/warning/danger on white all ≥ 5.0 |

**Result:** every text pair passes. No colour changes needed.

## Rules for FRONTEND
- `accent` and `secondary` are for backgrounds, borders and art only. Never use them for text.
- On `secondary` or `accent` backgrounds use `text`, never white (birthday pink + white fails).
- appUi `muted` passes only on `bg`/`surface`. Don't put muted text on grey chips; use `text` there.

## tokens.ts v1 (shipped, additive)
- `brand.name` = "headCount", plus `brand.sub`.
- Optional per-theme `onSecondary` / `onAccent` (all ≥ 5.9:1) and `headingMinPx` (decorative heading fonts only at or above this size).
- `appUi`: `space`, `type` and `shadow` scales, `tapMin`, `maxWidth`, `status` (icon + colour per payment/RSVP state) and `bubbles` (Outbox SMS/WhatsApp colours).

## copy.ts v1 (shipped, additive)
Exported `ThemeCopy` type. New keys per theme: status headings, `owesLine`, `cashLine`, pay heading/buttons, `paidHeadline`, `confirmLine`, `nextLine`, `updatedBanner`, `goingTitle`/`goingEmpty`, `pollHint`.
