# headCount UI copy

General UI strings for FRONTEND to apply at review 1 (key → text). Theme-specific copy lives in `src/design/copy.ts`.
Voice: plain, warm, short. Money: friendly and factual, never guilt. Sentence case. No "Oops".
`{organiser}`, `{name}`, `{amount}`, `{n}`, `{deadline}` are placeholders.

## Brand
| Key | Text |
|---|---|
| brand.name | headCount |
| brand.tagline | Invites that collect the money. |
| brand.sub | RSVPs, payments and reminders in one link. |
| brand.footer | Sent with headCount |
| demo.pill | Demo data |

## Guest invite
| Key | Text |
|---|---|
| invite.replyBy | Reply by {deadline} |
| invite.price | {amount} per person |
| invite.free | Free |
| invite.going | Who's going ({n}) |
| invite.more / invite.less | More / Less |
| invite.updated.venue | Updated: the venue is now {venue} |
| invite.updated.time | Updated: new time, {date} |
| invite.updated.generic | The details have been updated |
| invite.closed | RSVPs closed on {deadline}. Message {organiser} to change your reply. |
| invite.full | Event is full |
| invite.invalid.title | This invite link doesn't work |
| invite.invalid.body | Ask the organiser to send it again. |
| invite.error | We couldn't load your invite. |
| invite.slow | Still working… |

## RSVP sheet
| Key | Text |
|---|---|
| sheet.step | Step {n} of {total} |
| sheet.details | Details |
| sheet.plusOne | Bringing a plus-one? |
| sheet.plusOneName | Their name |
| sheet.dietary | Dietary needs |
| sheet.dietaryHelp | e.g. vegetarian, no nuts |
| sheet.contact | How should we reach you? |
| sheet.consent.sms | OK to text me about this event |
| sheet.consent.whatsapp | OK to message me on WhatsApp about this event |
| sheet.consentError | Tick this so we can message you there |
| sheet.contactHelp | We'll only message you about this event. |
| sheet.noPhone | No phone number on file |
| sheet.pay | Your ticket |
| sheet.payYou | You |
| sheet.payYouPlus | You + {name} |
| sheet.payAlso | Also pay for {name} |
| sheet.total | Total |
| sheet.payNow | Pay {amount} now |
| sheet.cash | I'll bring cash |
| sheet.testNote | Secure test checkout. No real money. |
| sheet.next / sheet.done / sheet.skip | Next / Done / Skip |

## Status card
| Key | Text |
|---|---|
| status.going | You're going |
| status.maybe | Maybe |
| status.no | Not going |
| status.owes | {amount} to go |
| status.owesHint | Pay now or tell {organiser} you'll bring cash. |
| status.cash | Paying cash · {amount} |
| status.cashHint | Hand it to {organiser} on the night. They'll tick you off. |
| status.paidCash | Paid in cash ✓ |
| status.paidBy | Paid by {name} ✓ |
| status.refund | Refund due · {amount} |
| status.refundHint | {organiser} will sort out your refund. |
| status.next.going | We'll send a reminder the day before. |
| status.next.maybe | We'll check in before RSVPs close on {deadline}. |
| status.next.no | Thanks for letting {organiser} know. |
| status.change | Change my answer |
| status.calendar | Add to calendar |
| status.payOnline | Pay online instead |

## Checkout
| Key | Text |
|---|---|
| pay.ribbon | Test mode |
| pay.back | Back to invite |
| pay.covers | Covers: {names} |
| pay.button | Pay {amount} |
| pay.processing | Processing… |
| pay.secure | Test payment. No real money moves. |
| pay.error | Payment didn't go through. Try again. |
| pay.expired | This payment link has expired. |
| pay.success.sub | {amount} for {names} |
| pay.success.receipt | Receipt sent to {email} |
| pay.already | Already paid ✓ |

## Organiser
| Key | Text |
|---|---|
| landing.demo | Try the demo |
| landing.email | Log in with email |
| landing.pricing | Free for free events · 3% + €0.30 per paid ticket |
| login.label | Your email |
| login.button | Send me a login link |
| login.sent | Check your email. We sent a link to {email}. It works for 15 minutes. |
| login.invalidEmail | That doesn't look like an email address |
| login.expired | This login link has expired. |
| login.resend | Send a new link |
| events.title | Your events |
| events.new | New event |
| events.empty | No events yet. Your first invite takes about two minutes. |
| dash.going | Going |
| dash.people | {n} people |
| dash.collected | Collected |
| dash.owed | {amount} owed |
| dash.allPaid | All paid ✓ |
| dash.noReply | No reply |
| dash.attention | Needs attention ({n}) |
| dash.sorted | All sorted. Everyone has replied and paid. |
| dash.addFirst | Add guests to get started |
| dash.reason.owes | Owes {amount} online |
| dash.reason.cash | Cash {amount} |
| dash.reason.noReply | No reply |
| dash.reason.notInvited | Not invited |
| dash.reason.refund | Refund due {amount} |
| dash.action.nudge / gotIt / call / send | Nudge / ✓ Got it / Call / Send |
| dash.runReminders | Run reminders now |
| dash.offline | Offline · retrying |
| guests.empty | No guests yet. Paste a list from your group chat or upload a CSV. |
| guests.pasteHelp | One per line: Name, email, phone, group |
| guests.result | Added {added} · Skipped {dupes} duplicate(s) · {invalid} row(s) need fixing |
| polls.empty | No polls. Let guests vote on the date or the venue. |
| venues.pending | Searching Google Places and ranking with AI… usually 15–30s |
| venues.failed | Couldn't reach Google Places. |
| venues.none | No venues found. Try a wider area. |
| venues.current | Current venue |
| chase.draft | ✨ Draft chase messages |
| chase.pending | Writing friendly reminders… |
| chase.send | Send {n} messages |
| chase.empty | Nobody owes anything. Nice. |
| chase.callList | Call list |
| outbox.empty | Nothing sent yet. |
| outbox.simulated | Simulated |
| outbox.fallback | Sent by email instead ({channel} failed) |

## Delete event
| Key | Text |
|---|---|
| delete.menu | Delete event |
| delete.title | Delete "{title}"? |
| delete.draftBody | It hasn't been sent to anyone yet. This can't be undone. |
| delete.sentBody | {n} guests have their invite link. It will stop working. |
| delete.notify | Tell guests it's cancelled |
| delete.paidWarning | {n} guests have paid {amount} online. Refunds aren't automatic. Sort them out with each guest before you delete. |
| delete.seePaid | See who paid |
| delete.button | Delete event |
| delete.buttonNotify | Delete and tell {n} guests |
| delete.buttonSilent | Delete without telling anyone |
| delete.deleting | Deleting… |
| delete.error | Couldn't delete the event. Try again. |
| delete.toast | ✓ Deleted "{title}" |
| delete.toastNotified | ✓ Deleted · {n} guests told |
| delete.guestTitle | This event has been cancelled |
| delete.guestBody | {organiser} cancelled "{title}". |
| delete.message | ❌ {event_title} has been cancelled. Sorry for any trouble, and thanks for replying. |

## Toasts
| Key | Text |
|---|---|
| toast.invitesSent | ✓ Invites sent to {n} guests |
| toast.cash | ✓ {name} marked paid · {amount} |
| toast.undo | Undo |
| toast.venue | ✓ Venue updated · {n} guests told |
| toast.chaseSent | ✓ Sent {n} messages |
| toast.rsvpNo | Thanks for letting {organiser} know |
| toast.saveError | Didn't save. Try again |
| toast.retry | Retry |
| toast.session | Please log in again |

## Confirm sheets
See `ux/screens/confirm-sheets.md` (titles, bodies and buttons are final copy).
