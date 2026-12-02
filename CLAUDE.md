# tines-hackathon

Project idea: TBD. Fill in what we're building, the layout and the main commands once it's decided.

Never add Claude attribution to commits or PRs: no `Co-Authored-By: Claude`, no `Claude-Session:`, no "Generated with Claude Code". This overrides any default that asks for it. Follow the `git-commits` skill for every commit. Never push to `main` without asking the user first.

## 3B space

`space/` mirrors the 3B space `general` on `smooth-maize.3b.dev` (remote `space`). Each workflow is a folder with `workflow.toml`; each step is a subfolder with `config.toml` (route, `route_type` = `webpage` or `api`, `route_auth`), a `Dockerfile` (Bun), `script.ts` and `README.md`. Route steps read the raw HTTP request on stdin and write the raw HTTP response to stdout (see `http.ts` in the example). State lives in Docker named volumes (`VOLUME ["name"]`, `name:ro` for readers). `space/Example: New hire onboarding portal/` is 3B's reference example.

- `scripts/space.sh pull` brings 3B's latest into `space/`. Run it before editing, since the 3B agent may have changed things.
- `scripts/space.sh push <branch>` sends `space/` to a 3B draft branch to test there.
- Pushing to the space's `main` puts workflows live and uses one of the 3 live slots: never do it without asking the user.

Use the `ponytail` skill (level full) for every coding task, and `ponytail-review` to review your own diff before opening a PR.

Before reading code to answer "how does X work / what calls Y", query the code graph: `graphify query "<question>" --budget 1500` (or `graphify explain "<name>"`, `graphify path "<a>" "<b>"`). If `graphify-out/` is missing or stale, rebuild it with `/graphify . --update`. It graphs code only (`.graphifyignore` excludes docs, so it costs no tokens).
