#!/usr/bin/env bash
# Sync space/ with the 3B space by snapshot (no shared history needed). Usage:
#   scripts/space.sh pull               # replace space/ with 3B's latest main (then review + commit)
#   scripts/space.sh push <branch>      # push space/ as one commit on top of that 3B branch
#   scripts/space.sh push main --live   # push live (main is what 3B runs)
# The tenant allows 3 workflows in total, counted across every branch and past push.
# Route secrets: config.toml in git holds placeholders like __EXTERNAL_ID_GUEST__. The real values live
# only in .3b-route-ids (git-ignored, created on first push) and in 3B itself.
set -euo pipefail
REMOTE=${SPACE_REMOTE:-space}
IDS=.3b-route-ids
cd "$(dirname "$0")/.."

ensure_ids() {
  [ -f "$IDS" ] || { for k in GUEST ORG NOTIFY; do echo "$k=$(openssl rand -hex 24)"; done > "$IDS"; chmod 600 "$IDS"; echo "Created $IDS (keep it safe, never commit it)"; }
}
# fill: placeholder → real id; strip: real id → placeholder
swap() {
  local dir=$1 mode=$2
  while IFS='=' read -r k v; do
    [ -n "$k" ] || continue
    if [ "$mode" = fill ]; then from="__EXTERNAL_ID_${k}__"; to=$v; else from=$v; to="__EXTERNAL_ID_${k}__"; fi
    { grep -rl --include=config.toml -- "$from" "$dir" 2>/dev/null || true; } | while read -r f; do sed -i "s/$from/$to/g" "$f"; done
  done < "$IDS"
}

case "${1:-}" in
  pull)
    git fetch -q "$REMOTE" main
    rm -rf space && mkdir space && git archive FETCH_HEAD | tar -x -C space
    rm -rf "space/headCount API/Web/site"   # build output, made at push time
    [ -f "$IDS" ] && swap space strip
    echo "space/ now matches 3B main. Review with git status, then commit." ;;
  push)
    branch=${2:?branch name required}
    if [ "$branch" = main ] && [ "${3:-}" != --live ]; then
      echo "Pushing to main makes workflows live. Re-run with --live if you mean it." >&2; exit 1
    fi
    scripts/sync-lib.sh
    [ -z "$(git status --porcelain space)" ] || { echo "Commit space/ first." >&2; exit 1; }
    ensure_ids
    tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
    git archive HEAD:space | tar -x -C "$tmp"
    swap "$tmp" fill
    [ -d "$tmp/headCount API/Web" ] && bun scripts/web/build.ts "$tmp/headCount API/Web/site"
    if grep -rq --include=config.toml "__EXTERNAL_ID_" "$tmp"; then echo "Unfilled external_id placeholder; add it to $IDS." >&2; exit 1; fi
    tree=$(GIT_INDEX_FILE="$tmp.idx" bash -c 'git --work-tree="$1" add -A . && git write-tree' _ "$tmp"); rm -f "$tmp.idx"
    parent=$(git ls-remote "$REMOTE" "refs/heads/$branch" | cut -f1)
    [ -n "$parent" ] && git fetch -q "$REMOTE" "$branch"
    commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "$(git log -1 --format=%s)")
    git push "$REMOTE" "$commit:refs/heads/$branch" ;;
  *) sed -n '2,8p' "$0"; exit 1 ;;
esac
