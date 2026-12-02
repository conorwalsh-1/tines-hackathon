# Dashboard tabs — Guests · Polls · Venues · Chase · Outbox

All neutral `appUi`. Each tab: loading skeleton, empty state, error + retry.

## Guests
```
│ [All 7][Going 4][Owes 2][Cash 1][No reply 1][Not invited 1] │ filter chips, scroll
│ Aoife Byrne      ✓ Going · ✓ Paid        ✉ │
│ Cian Byrne       ✓ Going · ✓ Paid by Aoife ✉ │
│ Niamh Ryan +Tom  ✓ Going · 💶 Cash €50   🟢 │
│ Seán Murphy      ? No reply              💬 │
│ Ciara Kelly      ? Maybe                 ✉ │
│ Darragh O'Neill  ✓ Going · ⏳ €25 · 🥗     ✉ │
│ Oisín Walsh      Not invited [Send]      ✉ │
│ [+ Add guests]                              │
```
- Tap a row → detail sheet: contact, RSVP, plus-one, dietary, answers, payment, channel, "Copy invite link", "Mark cash paid".
- Channel icons: ✉ email, 💬 SMS, 🟢 WhatsApp (with text label in the detail sheet).
- **Add guests sheet**: tabs "One by one" (name, email, phone, group) · "Paste" (textarea, placeholder shown as helper text above: `Name, email, phone, group` one per line) · "CSV" (file picker). Result summary: "Added 5 · Skipped 1 duplicate · 1 row needs fixing (row 4: needs an email or phone)".
- Empty: "No guests yet. Paste a list from your group chat or upload a CSV."

## Polls
- Card per poll: question, options with count bars, "Open · closes Fri 11 Dec" / "Closed · Fri 18 won".
- [+ New poll] sheet: type (Date / Venue), question (prefilled "Which night works best?" / "Where should we go?"), options (date pickers or venue suggestions), closes at (optional).
- [Close poll] → confirm → if tie: tie sheet "It's a tie. Pick the winner." → then broadcast confirm.
- Empty: "No polls. Let guests vote on the date or the venue."

## Venues (venue finder)
```
│ Find a venue                                 │
│ Area [Limerick      ] People [40]            │
│ Budget [€][€€✓][€€€][€€€€]                   │
│ Anything else? [quiet room, near the train ] │
│ [        Find venues        ]                │
```
- Pending: 5 skeleton cards + "Searching Google Places and ranking with AI… usually 15–30s". Poll every 2s.
- Results: ranked cards:
```
│ 1  The Locke Bar          ★ 4.6 (1,203) €€ │
│    "Private upstairs room fits 40, central,│
│     great for Christmas parties."    ✨ AI │
│    [Maps ↗]  [Add to poll]  [Set venue]    │
```
- Set venue → broadcast confirm (preview + count). Current venue card shows "Current venue" tag instead of the button.
- Failed: "Couldn't reach Google Places." [Try again]. Empty results: "No venues found. Try a wider area."

## Chase
```
│ Chase money owed                             │
│ [ ✨ Draft chase messages ]                   │ primary
│ ── after drafting ──                         │
│ ☑ Darragh O'Neill · €25 · ✉ Email            │
│   Subject [Quick one about Friday 🎄]        │
│   [Hi Darragh! Just a nudge — your €25 for…] │ editable textarea, char count for SMS
│ ☑ Niamh Ryan · €50 cash · 🟢 WhatsApp         │
│   [Hey Niamh! Looking forward to Friday…  ]  │
│ [        Send 2 messages        ]            │ sticky
│ Call list                                    │ h2
│ Seán Murphy   No reply      [📞 Call]        │
│ Niamh Ryan    Cash €50      [📞 Call]        │
```
- Pending: "Writing friendly reminders…" + skeletons.
- After send: toast "Sent 2 messages", drafts collapse into "Sent ✓" rows.
- Empty: "Nobody owes anything. Nice."
- Call list: sorted by amount owed; reason as words ("Owes €25 online", "Cash €50", "No reply").

## Outbox
- Newest first. Email rows: ✉ subject + first line, status chip ("Sent").
- SMS/WhatsApp: rendered as a chat bubble inside a mini phone frame (WhatsApp green `#DCF8C6` bubble with `#111` text; SMS grey `#E5E5EA`), tag "Simulated".
- Fallback messages: "↩ Sent by email instead (WhatsApp failed)".
- Empty: "Nothing sent yet."
