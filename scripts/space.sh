#!/usr/bin/env bash
# Sync space/ with the 3B space. Usage:
#   scripts/space.sh pull               # bring 3B's latest main into space/
#   scripts/space.sh push <branch>      # push space/ to a 3B draft branch
#   scripts/space.sh push main --live   # push live (uses a live-workflow slot; ask first)
set -euo pipefail
REMOTE=${SPACE_REMOTE:-space}
case "${1:-}" in
  pull) git subtree pull --prefix=space "$REMOTE" main --squash -m "Pull 3B space into space/" ;;
  push)
    branch=${2:?branch name required}
    if [ "$branch" = main ] && [ "${3:-}" != --live ]; then
      echo "Pushing to main makes workflows live. Re-run with --live if you mean it." >&2; exit 1
    fi
    git subtree push --prefix=space "$REMOTE" "$branch" ;;
  *) sed -n '2,5p' "$0"; exit 1 ;;
esac
