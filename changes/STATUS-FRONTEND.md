# STATUS-FRONTEND
- Done: scaffold (Next.js 15 + Tailwind + zod/tsx), `contracts/types.ts` v1, `src/design/` v0 (UX owns from now), stateful mocks for every action, `/api/guest` + `/api/org` proxy (mock switch + `MOCK_ACTIONS`), typed client + `usePoll`.
- Doing next: `/i/[token]` invite page, `/pay/[token]` test checkout, then landing/login and dashboard. Vercel deploy.
- Blocked: nothing. Running on mocks until BACKEND marks routes done. Proxy sends `Authorization: Bearer <secret>`; tell us in a CR if 3B routes need a different auth header.
