**Control onboarding demo** is the authoritative state writer for the demo.

**Trigger:** HTTP route `/onboarding-command` (`route_type = "api"`, `route_auth = "space"`). Records each accepted command, including `RESET_DEMO`, as its own new file under `onboarding/commands/`, and rebuilds the state by replaying those files over the seed.

It accepts a single JSON command per POST (`commandId`, `commandType`, optional `caseId`, `expectedVersion`, `payload`), validates it, enforces legal state transitions and idempotency (repeated `commandId` returns the original result), records audit events, and recomputes readiness/reporting inputs. Only accepted commands are recorded. `RESET_DEMO` requires `payload.confirm === "RESET"`. See [`api.json`](api.json) for the contract and [`script.ts`](script.ts) for the router.

The domain engine lives in [`engine/`](engine/), one module per responsibility: `build.ts`, `policy.ts`, `adapters/`, `lifecycle.ts`, `ops.ts`, `checkins.ts`, `friction.ts`, `commands.ts`, `reporting.ts`, `seed.ts`, `store.ts`.
