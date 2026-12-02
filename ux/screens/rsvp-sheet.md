# RSVP bottom sheet (Details → Contact → Pay) + poll card

**Purpose:** collect the extras without making RSVP feel like a form. Every field is optional; the guest can finish at any step.

## Wireframe — step 1 Details
```
┌─────────────────────────────┐
│ ━━━                         │ drag handle
│ ● ○ ○   Details     Skip ›  │ step dots + "Skip" (text button)
│                             │
│ Bringing a plus-one?   [◯ ] │ switch. On → name field appears
│ Their name                  │
│ [ Tom                    ]  │
│ Dietary needs               │
│ [ e.g. vegetarian        ]  │
│ Any song requests?          │ custom questions, one per field
│ [                        ]  │
│                             │
│ [         Next          ]   │ primary
└─────────────────────────────┘
```
## Step 2 Contact
```
│ ○ ● ○   How should we reach you?          │
│ [✉ Email ✓] [💬 SMS] [🟢 WhatsApp]        │ chips, single select
│ ☐ OK to message me on WhatsApp about      │ shown only for SMS/WhatsApp
│   this event                              │ required for that chip
│ We'll only message you about this event.  │ muted helper
│ [            Next / Done            ]     │
```
- Chips show the address used: "Email · aoife@…", "SMS · +353 87…". A chip with no address on file is disabled with helper "No phone number on file".
- If the guest picks SMS/WhatsApp without ticking consent → inline error under the checkbox "Tick this so we can message you there", button stays enabled (validation on submit, never disabled-without-reason).
- **On Next: call `submit_rsvp`.** Button shows a spinner; on error toast "Didn't save. Try again" and keep inputs.

## Step 3 Pay (Yes and price > 0 only)
```
│ ○ ○ ●   Your ticket                       │
│ You            €25                        │
│ ☐ Also pay for Cian            €25        │ unpaid group members only
│ ─────────────────────                     │
│ Total          €25                        │ updates live
│ [          Pay €25 now           ]        │ primary
│ [        I'll bring cash         ]        │ secondary
│ Secure test checkout. No real money.      │ muted, 12px
```
- Plus-one doubles "You": "You + Tom   €50".
- "I'll bring cash" → `submit_rsvp` with `payment_method: "cash"` → confirmation card.
- "Pay now" → `start_payment` → navigate to `pay_url`.

## Poll card (on the invite page, not in the sheet)
- Each option is a full-width toggle button (44px+), `aria-pressed`. Count + thin bar on the right. Multi-select. Optimistic toggle, `cast_vote`, revert + toast on error.
- Footer: "Tap all that work for you · closes {date}". Closed: winner row ✓ + "Poll closed".

## Motion
Sheet slides up 250ms; steps cross-fade 150ms. Reduced motion: no slide, instant swap. Focus moves to the step heading on each step.

## Accessibility
Sheet = `role="dialog"` `aria-modal`, labelled by the step heading; Esc / drag-down / tap scrim closes it (the RSVP is already saved after step 2). All inputs have visible labels. Step dots have text "Step 2 of 3".
