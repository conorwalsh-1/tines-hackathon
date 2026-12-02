# E. Venue finder (old Story E)

**Purpose:** suggest venues for an event; organiser picks one (or turns suggestions into a poll).
**Where:** Organiser API actions `venue_search`, `venue_results`, `set_venue` (code `venueSearch` in `lib/jobs.ts`).
**Trigger:** `POST /headcount-org`, session required.
**Volume kinds:** `venue_searches`, `venue_suggestions`; `set_venue` also writes `events` and may broadcast.

## Flow

1. `venue_search {event_id, area?, budget, headcount?, notes?}`: `area` falls back to the event's `area`; `budget` must be one of `€ €€ €€€ €€€€`; `headcount` falls back to capacity then 20. Creates a search record (`pending`).
2. **Runs inline (synchronous):** Google Places Text Search (8 s timeout, theme-specific query, 15 results) then Claude ranks the best 5 with a short `ai_reason` (12 s timeout). Fallbacks:
   - no `ANTHROPIC_API_KEY` or fewer than 3 valid picks: top 5 by rating with a templated reason;
   - **no `GOOGLE_PLACES_API_KEY`**: the 5 seeded demo venues (copied with new ids);
   - Places key set but the call fails or returns nothing: search is saved `failed` (`error: "Places search failed"`).
3. Returns `{search_id, status:"pending"}` (contract says always pending). The search is already `done`, so the first `venue_results` returns the list.
4. `venue_results {search_id}`: `{status, suggestions[]}` sorted by `rank` (empty unless `done`).
5. `set_venue {event_id, suggestion_id}`: copies name, address, maps URL onto the event, bumps `version`, broadcasts `event_update` if the event is `sent`. For a vote instead, create a `venue` poll whose option `value` is a `suggestion_id`; `close_poll` applies the winner.

## Samples

```jsonc
{"action":"venue_search","data":{"event_id":"evt_xmas","area":"Limerick","budget":"€€","headcount":40,"notes":"private room"},"session_token":"sess_demo"}
{"ok":true,"data":{"search_id":"srch_oGdx50sLfmF2","status":"pending"}}

{"action":"venue_results","data":{"search_id":"srch_oGdx50sLfmF2"},"session_token":"sess_demo"}
{"ok":true,"data":{"status":"done","suggestions":[
 {"suggestion_id":"sug_Y5OEWoY8oZja","event_id":"evt_xmas","search_id":"srch_oGdx50sLfmF2","place_id":"mock_1","name":"The Savoy Hotel","address":"Henry St, Limerick","rating":4.6,"rating_count":1850,"price_level":"PRICE_LEVEL_EXPENSIVE","maps_url":"https://www.google.com/maps/search/?api=1&query=The%20Savoy%20Hotel%20Henry%20St%2C%20Limerick","ai_reason":"Private function rooms for 40 with festive set menus.","rank":1},
 "…4 more…"]}}

{"action":"set_venue","data":{"event_id":"evt_xmas","suggestion_id":"sug_kyzVygwHcf3w"},"session_token":"sess_demo"}
{"ok":true,"data":{"event":{"venue_name":"Dolans Warehouse","venue_address":"3-4 Dock Rd, Limerick","version":2,"…":"…"},"broadcast":true}}
```

## Common failure and fix

- **`budget must be € to €€€€`:** the app sent a word like "cheap".
- **`status:"failed"`:** Places key invalid or the Places API (New) is not enabled for it; fix the key or remove it to use the demo list.
- **Same venues for every area:** expected with no Places key (demo list).
- **Search takes ~20 s:** both external calls running to their timeouts; the 60 s step timeout still covers it.
