# Seed data

**Scenario (SHARED section 8):** organiser `org_demo` (session `sess_demo`) runs *Team Christmas Party* (`evt_xmas`, Fri 18 Dec 2026 19:30 UTC, The Locke Bar, Limerick, EUR 25 per head, capacity 40, RSVP deadline 12 Dec, status `sent`) with 7 guests, one date poll with 3 votes, a completed group payment, five demo venue suggestions and three sent invites.

| Guest | Token | State |
|---|---|---|
| Aoife Byrne | `tok_aoife` | yes, group `grp_1`, paid online for herself and Cian |
| Cian Byrne | `tok_cian` | yes, group `grp_1`, paid by Aoife |
| Niamh Ryan | `tok_niamh` | yes + Tom, WhatsApp, cash, EUR 50 owed |
| Seán Murphy | `tok_sean` | pending, SMS only (no email) |
| Ciara Kelly | `tok_ciara` | maybe |
| Darragh O'Neill | `tok_darragh` | yes, online, vegetarian, unpaid |
| Oisín Walsh | `tok_oisin` | not invited yet |

The full record set is in [`../seed/seed.json`](../seed/seed.json) (one array per volume kind). It is generated from `tines/lib/seed.ts`:

```bash
bun -e 'import {buildSeed} from "./tines/lib/seed"; console.log(JSON.stringify(buildSeed().records,null,2))' > seed/seed.json
```

## How it loads

No CSVs: 3B has no Records, so there is nothing to import. The volume **self-seeds on the first request** (any route, any action): `ensureSeeded()` writes one JSON file per record under `/storage/headcount/<kind>/<id>.json` and a `.seeded` marker. Nothing to do at deploy time.

## Reset for rehearsals

```bash
curl -s -X POST https://<tenant>.3b.run/headcount-org -H 'content-type: application/json' \
  -d '{"action":"reset_demo","session_token":"sess_demo","data":{"confirm":"RESET"}}'
# → {"ok":true,"data":{"reset":true}}
```

This wipes all records (including anything created during the rehearsal, message history and real organiser accounts) and reloads the scenario. `config.json` settings survive. Anyone with the route URL can call it, so never share the URL publicly.
