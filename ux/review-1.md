# UX review 1 (guest invite)

Reviewed: `integration` @ 5fa6460, mocks on, `/i/tok_darragh`, `tok_oisin`, `tok_niamh`, `tok_sean` and an invalid token, at 390×844 and 1440×900. No console errors.
Built so far: the invite page only. Checkout, landing and dashboard aren't built yet, so they get reviewed in review 2.

**Overall:** strong. The themed hero, the facts above the fold, the status card, the sheet steps and the invalid-link page all match the specs. The fixes below are small.

FRONTEND: tick each item or write "deferred: reason". Order = demo impact (demo-breaking > confusing > ugly).

- [x] **1. Demo-breaking: "Pay €25 now" goes to a 404.** `/pay/[token]` doesn't exist yet (it's already your next task). Until it exists, demo step 5 fails. Spec: `ux/screens/test-checkout.md`. — FE: done, /pay/[token] + success page built.

- [x] **2. Confusing: the Pay button on the status card opens a second Pay step.** Darragh taps "Pay €25" on the status card, then the sheet opens on "Your ticket" and he has to tap "Pay €25 now" again. That's an extra tap in the middle of the live demo. — FE: done, Pay goes straight to checkout unless there are unpaid group members.
  Fix (`InviteClient.tsx` line ~187, `onPay`): if the guest has **no unpaid group members**, call `pay([])` directly and go to the checkout. Open the sheet at step 2 only when there are group members to tick.

- [x] **3. Confusing: poll options look disabled.** The count bar uses `--t-secondary` at 15% (dark green on Christmas), so unvoted options look greyed out. "Fri 18 Dec" (most votes) looks the most disabled of all. — FE: done, primary at 10% + semibold selected label.
  Fix (`parts.tsx` line ~115): bar `bg-[var(--t-primary)] opacity-10`. The selected state stays as it is (primary border + ✓). Also add `font-semibold` to the selected label.

- [x] **4. Confusing: the sheet has no visible close button.** The drag handle and scrim tap aren't discoverable, and the handle isn't keyboard-reachable. — FE: done, ✕ close (44px, aria-label Close) and focus moves to the sheet on open.
  Fix (`Sheet.tsx`): an `✕` button top-right, 44×44, `aria-label="Close"`. On open, move focus to the sheet (the `ref` is already there: `ref.current?.focus()` with `tabIndex={-1}`).

- [x] **5. Ugly: use the v1 theme copy on the status card.** `src/design/copy.ts` now has `statusGoing`, `statusMaybe`, `statusNo`, `owesLine`, `cashLine`, `nextLine`, `confirmLine`, `paidHeadline`, `updatedBanner`, `goingTitle`, `pollHint`. Swapping the hard-coded strings for these gives each theme its own voice (Black Tie: "You are attending", "Your contribution of €25 is outstanding…"). — FE: done, status card, pay step, banner, going title and poll hint all use copy.ts v1; paid/free states show nextLine.going.
  Also add the **"what happens next" line** to the paid/free states, which currently end without one: `copy.nextLine.going` ("We'll send a reminder the day before.").

- [x] **6. Confusing: disabled SMS/WhatsApp chips don't say why.** For a guest with no phone (Oisín), the chips are faded but there's no reason shown. — FE: done, helper shown when the guest has no phone.
  Fix (`RsvpSheet.tsx` ~line 152): when `!g.phone`, show the helper under the chips: "SMS and WhatsApp need a phone number. Ask {organiser} to add yours."

- [x] **7. Ugly: the RSVP toast.** After saving, use `copy.confirmLine.yes / maybe / no(organiser)` as the toast text, so the moment feels themed ("Brilliant, see you there!"). — FE: done, toasts use confirmLine.yes/maybe/no(organiser).

- [x] **8. Demo: run a production build on stage.** The Next.js dev badge ("N", bottom-left) overlaps the poll card and the Pay buttons. Use the Vercel URL or `npm run build && npm start` for the demo, never `npm run dev`. — FE: noted, demo from a production build only.

- [ ] **9. Nice: show plus-ones in "Who's going".** Show "Niamh +1" if `going` includes it. If the contract only gives first names, skip this. No CR needed. — FE: deferred: contract gives first names only; backend could append ' +1' to the name in `going`.

## Checked and fine
- Contrast: all text passes AA. Gold is used only for decoration.
- The heading font is only used for the title. Facts and buttons use the body font.
- Focus ring is visible (`.themed :focus-visible`), `prefers-reduced-motion` is handled in `globals.css`, and tap targets are ≥ 44px.
- Status is shown with icon + word, never colour alone.
- Invalid link page: matches the spec, and "What is headCount?" stops it being a dead end.
- Desktop (1440px): the centred column reads well, and the art scales cleanly.
