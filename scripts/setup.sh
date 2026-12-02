#!/usr/bin/env bash
# One-time setup for every team member. Run from the repo root: scripts/setup.sh
set -uo pipefail

ok()   { printf "  \033[32m✓\033[0m %s\n" "$1"; }
miss() { printf "  \033[31m✗\033[0m %s — %s\n" "$1" "$2"; }

echo "Checking tools"
command -v git     >/dev/null && ok git     || miss git     "install git"
command -v gh      >/dev/null && ok gh      || miss gh      "https://cli.github.com, then: gh auth login"
command -v python3 >/dev/null && ok python3 || miss python3 "install Python 3.12"
if ! command -v uv >/dev/null; then
  echo "  installing uv"; curl -LsSf https://astral.sh/uv/install.sh | sh
fi
command -v uv      >/dev/null && ok uv      || miss uv      "restart your shell so uv is on PATH"
command -v claude  >/dev/null && ok "Claude Code" || miss "Claude Code" "see https://code.claude.com/docs"

echo "Installing graphify CLI (code graph for agents, pinned to match .claude/skills/graphify)"
uv tool install "graphifyy==0.9.121" >/dev/null 2>&1 && ok "graphify" || miss "graphify" "uv tool install graphifyy==0.9.121"

git config core.hooksPath .githooks && ok "git hooks (strip AI attribution from commit messages)"
if [ -z "$(git config user.email)" ]; then
  miss "git identity" "git config user.name \"<your GitHub name>\" && git config user.email \"<your GitHub email>\""
else
  ok "git identity: $(git config user.name) <$(git config user.email)>"
fi

# 3B space remote (Git URL from the space settings; username anything, password = 3B API key)
git remote get-url space >/dev/null 2>&1 || git remote add space https://smooth-maize.3b.dev/spaces/general.git
ok "3B space remote: $(git remote get-url space)"
