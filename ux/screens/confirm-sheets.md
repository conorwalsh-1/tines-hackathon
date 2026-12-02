# Confirm sheets and toasts

Required by SHARED §10: send invites, broadcast change, chase send, close poll (+ guest "no after paying"). Not confirmed: cash tick (undo toast), votes, RSVP changes.

Pattern: bottom sheet, title as a question, a short preview, primary button repeats the verb + count, secondary "Cancel". Destructive-ish actions still use `primary` (they aren't destructive), never red.

| Sheet | Title | Body | Primary |
|---|---|---|---|
| Send invites | "Send invites to 6 guests?" | "4 by email · 1 by SMS · 1 by WhatsApp. SMS and WhatsApp are simulated in this demo." | "Send 6 invites" |
| Send one | "Send Oisín's invite?" | "By email to oisin@rsvpay.test" | "Send invite" |
| Broadcast change | "Tell guests about the change?" | Preview bubble with `change_summary` ("📍 New venue: Dolan's Warehouse, Limerick"), then "Goes to 5 guests who are going or maybe." | "Save and notify 5" |
| Save without broadcast | (secondary link on the same sheet) | — | "Save without telling anyone" |
| Chase send | "Send 2 messages?" | "1 email · 1 WhatsApp. You can't unsend." | "Send 2" |
| Close poll | "Close this poll?" | "Fri 18 Dec is winning (2 votes). The event date will change and guests will be told." | "Close poll" |
| Tie | "It's a tie" | "Pick the winner:" + option buttons | (option buttons) |
| Guest: No after paying | "Change to not going?" | "You've already paid €25. {organiser} will sort out a refund with you." | "Yes, I can't make it" |

## Toasts
Bottom, above the sticky bar, 4s (8s with an action), max one at a time, `aria-live="polite"`.
- Success: "✓ Invites sent to 6 guests" · "✓ Niamh marked paid · Undo" · "✓ Venue updated · 5 guests told" · "✓ Sent 2 messages"
- Error: "Didn't save. Try again" with [Retry] action — never a dead end.
