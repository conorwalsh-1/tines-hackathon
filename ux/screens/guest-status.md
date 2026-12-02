# Guest status card + confirmation

**Purpose:** a returning guest sees where they stand in one glance, and what happens next.

## Status card (top of the invite for anyone who has responded)
```
┌─────────────────────────────┐
│ ✓ You're going              │ h2, icon + word
│ 💶 Paid ✓  · +1 Tom          │ payment line (see table)
│ We'll send a reminder the   │ "what happens next", muted
│ day before.                 │
│ [📅 Add to calendar]         │ secondary
│ Change my answer            │ text button → RSVP buttons + sheet prefilled
└─────────────────────────────┘
```
| Guest state | Line 1 | Line 2 | Next line | Extra button |
|---|---|---|---|---|
| yes · paid_online | ✓ You're going | {paidBadge} | We'll send a reminder the day before. | Add to calendar |
| yes · paid by other | ✓ You're going | Paid by {name} ✓ | same | Add to calendar |
| yes · unpaid · online | ✓ You're going | ⏳ €25 to go | Pay now or tell {organiser} you'll bring cash. | **Pay €25** (primary) |
| yes · unpaid · cash | ✓ You're going | 💶 Paying cash · €25 | Hand it to {organiser} on the night. | Pay online instead |
| yes · paid_cash | ✓ You're going | Paid in cash ✓ | We'll send a reminder the day before. | Add to calendar |
| yes · not_required | ✓ You're going | Free event | same | Add to calendar |
| maybe | ? Maybe | — | We'll check in before RSVPs close on {deadline}. | **I'm in** |
| no | ✕ Not going | — | Thanks for letting {organiser} know. | — |
| no · refund_due | ✕ Not going | Refund due · €25 | {organiser} will sort out your refund. | — |

Only one primary button. If there's money owed, "Pay" is primary; otherwise none.

## Confirmation (right after submitting the sheet)
Same card, plus a one-off animation: card fades + rises 8px (reduced motion: none), and a toast with the themed confirmation line (`copy.ts` `confirmLine`). Focus moves to the card heading.

## Accessibility
Card is a `<section aria-labelledby>`. Icons are `aria-hidden`; the word carries the meaning.
