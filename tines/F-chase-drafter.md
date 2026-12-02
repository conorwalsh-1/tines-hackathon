# F. Chase drafter (old Story F)

**Purpose:** AI-drafted, organiser-approved reminder messages for guests who owe money or have not replied, plus a call list for the rest.
**Where:** Organiser API actions `chase_drafts`, `chase_list`, `chase_send` (code `chaseDrafts`, `callList` in `lib/jobs.ts`).
**Trigger:** `POST /headcount-org`, session required.
**Volume kinds:** `messages` (drafts), `guests` (`last_nudged_at`), reads `events organisers`.

## Flow

1. `chase_drafts {event_id}`: picks invited guests who are `yes` + `unpaid` (paid event) or `pending` with the deadline less than 72 h away. Calls Claude once for all of them (15 s timeout), tone by event theme, SMS/WhatsApp bodies capped at 300 chars. **No key or failure: template text** (reply nudge, cash reminder or pay link). Saves one `messages` record per guest with `status:"draft"` and a shared `batch_id`. Returns `{batch_id, status:"pending"}` (contract) though drafts already exist.
2. `chase_list {event_id, batch_id?}`: `{status:"done", drafts[], call_list[]}`; latest batch by default. `call_list` = guests with a phone who are unpaid (`unpaid_online` or `cash_owed`) or `no_reply`, biggest amount first, with a `tel:` link. Not limited to the drafted guests.
3. `chase_send {message_ids[], edits?{message_id: text}}`: for each still-`draft` chase message, applies the organiser's edit, marks `approved`, sends through the router ([C](C-notifications.md)) forcing the drafted channel (so the message goes out as the record, same `message_id`), stamps `last_nudged_at`. Returns `{sent}`; unknown or already sent ids are skipped.

## Samples (seed, after Seán RSVPed yes)

```jsonc
{"action":"chase_drafts","data":{"event_id":"evt_xmas"},"session_token":"sess_demo"}
{"ok":true,"data":{"batch_id":"batch_4MgxxZneDSMx","status":"pending"}}

{"action":"chase_list","data":{"event_id":"evt_xmas"},"session_token":"sess_demo"}
{"ok":true,"data":{"status":"done","drafts":[{"message_id":"msg_Vgl5XjLqvQXE","guest_id":"g_sean","guest_name":"Seán Murphy","channel":"sms","type":"chase","subject":null,
  "body":"Hi Seán! So glad you're coming to Team Christmas Party. When you get a sec, the €25 can be paid here: http://localhost:3000/i/tok_sean","status":"draft","batch_id":"batch_4MgxxZneDSMx","…":"…"}],
 "call_list":[{"guest_id":"g_sean","name":"Seán Murphy","phone":"+353870000004","tel_link":"tel:+353870000004","amount_owed_cents":2500,"reason":"unpaid_online"},
  {"guest_id":"g_oisin","name":"Oisín Walsh","phone":"+353870000007","tel_link":"tel:+353870000007","amount_owed_cents":0,"reason":"no_reply"}]}}

{"action":"chase_send","data":{"message_ids":["msg_Vgl5XjLqvQXE"],"edits":{"msg_Vgl5XjLqvQXE":"Hi Seán, quick one: €25 for the party please!"}},"session_token":"sess_demo"}
{"ok":true,"data":{"sent":1}}
```
With the pristine seed (Seán has not RSVPed) the drafts are for Niamh (yes, cash, unpaid: cash reminder) and Darragh (yes, online, unpaid: pay link) while the deadline is more than 72 h away; Seán and Oisín only show in the call list as `no_reply` (Oisín only once invited).

## Common failure and fix

- **`drafts: []`:** nobody qualifies (everyone paid, or deadlines more than 72 h away for no-replies). Not an error; use the call list.
- **`sent: 0`:** ids already sent, or not chase drafts; call `chase_list` again for fresh ids.
- **Draft sounds generic:** no `ANTHROPIC_API_KEY`, so template text is used.
