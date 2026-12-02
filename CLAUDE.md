# tines-hackathon

Project idea: TBD. Fill in what we're building, the layout and the main commands once it's decided.

Use the `ponytail` skill (level full) for every coding task, and `ponytail-review` to review your own diff before opening a PR.

Before reading code to answer "how does X work / what calls Y", query the code graph: `graphify query "<question>" --budget 1500` (or `graphify explain "<name>"`, `graphify path "<a>" "<b>"`). If `graphify-out/` is missing or stale, rebuild it with `/graphify . --update`. It graphs code only (`.graphifyignore` excludes docs, so it costs no tokens).
