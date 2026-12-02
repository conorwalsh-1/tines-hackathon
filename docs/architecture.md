# headCount architecture

```mermaid
flowchart LR
  B[Browser<br/>guest or organiser] --> N

  subgraph V[Vercel]
    N["Next.js<br/>/api/guest and /api/org<br/>(holds the 3B route URLs)"]
  end

  N -- "POST {action, data, session_token}" --> G
  N -- "POST {action, data, session_token}" --> O

  subgraph T[Tines 3B]
    subgraph W1[workflow: headCount API]
      G["Guest API<br/>/headcount-guest"]
      O["Organiser API<br/>/headcount-org"]
      S["Scheduler<br/>hourly cron"]
      D[("volume: headcount<br/>one JSON file per record")]
    end
    subgraph W2[workflow: headCount Notifications]
      M["Send notification<br/>/headcount-notify"]
    end
  end

  S --> O
  G --> D
  O --> D
  S --> D
  G -- "messages" --> M
  O -- "messages" --> M

  M -- "real email" --> R[Resend]
  M -. "simulated, Twilio-shaped" .-> W[SMS / WhatsApp]
  O -- "venue search" --> P[Google Places]
  O -- "AI ranking, chase drafts,<br/>change summaries" --> C[Claude]
  G -. "disabled production path,<br/>test checkout in the demo" .-> X[Stripe]
```

## Notes

- **Synchronous API.** Each action is one request and one response (`{ok, data}` or `{ok:false, error, status}`); venue search and chase drafting finish inside the request and the app polls once.
- **Route auth.** The workflows use `external_id` routes: the unguessable URL is the credential, kept server-side in Vercel, never in the browser. An optional Bearer secret adds a second check.
- **Fallbacks everywhere.** No Resend key: email is `simulated`. No Places key: demo venue list. No Claude key (or a timeout): template text. SMS/WhatsApp failure re-sends by email. The demo never depends on an external service.
- **Idempotent payments.** `complete_payment` on a finished session returns the same result without re-marking guests or re-sending the receipt, so webhook retries are safe.
- **One file per record.** Storage is `/storage/headcount/<kind>/<id>.json`, written atomically, so concurrent requests never clobber each other; no database to run.
- **Self-seeding.** The first request loads the demo scenario; `reset_demo` restores it for rehearsals.
- **Two workflows (the tenant allows 3 in total, one slot spare).** `headCount API` holds the Guest API, Organiser API and Scheduler steps, so they share one `headcount` volume; `headCount Notifications` is stateless. Stories A to F map onto these; shared code lives in `tines/lib`.
- **Stripe** is a disabled production path (checkout session + signature check are written but off); the demo uses a test checkout.
