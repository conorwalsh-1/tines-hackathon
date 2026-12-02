#!/usr/bin/env bash
# Sync space/ with the 3B space by snapshot (no shared history needed). Usage:
#   scripts/space.sh pull               # replace space/ with 3B's latest main (then review + commit)
#   scripts/space.sh push <branch>      # push space/ as one commit on top of that 3B branch
#   scripts/space.sh push main --live   # push live (main is what 3B runs)
# The tenant allows 3 workflows in total, counted across every branch and past push.
set -euo pipefail
REMOTE=${SPACE_REMOTE:-space}
cd "$(dirname "$0")/.."
case "${1:-}" in
  pull)
    git fetch -q "$REMOTE" main
    rm -rf space && mkdir space && git archive FETCH_HEAD | tar -x -C space
    echo "space/ now matches 3B main. Review with git status, then commit." ;;
  push)
    branch=${2:?branch name required}
    if [ "$branch" = main ] && [ "${3:-}" != --live ]; then
      echo "Pushing to main makes workflows live. Re-run with --live if you mean it." >&2; exit 1
    fi
    scripts/sync-lib.sh
    [ -z "$(git status --porcelain space)" ] || { echo "Commit space/ first." >&2; exit 1; }
    parent=$(git ls-remote "$REMOTE" "refs/heads/$branch" | cut -f1)
    [ -n "$parent" ] && git fetch -q "$REMOTE" "$branch"
    commit=$(git commit-tree "HEAD:space" ${parent:+-p "$parent"} -m "$(git log -1 --format=%s)")
    git push "$REMOTE" "$commit:refs/heads/$branch" ;;
  *) sed -n '2,6p' "$0"; exit 1 ;;
esac
