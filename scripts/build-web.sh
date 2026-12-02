#!/usr/bin/env bash
# Build the Next.js app as static files for the Tines 3B Web step: build-web.sh <out-dir>
# Builds in a temp copy without src/app/api (the Web step answers /api/* itself).
set -euo pipefail
out=${1:?output dir required}
root=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
tar -C "$root" --exclude=./node_modules --exclude=./.git --exclude=./space --exclude=./.next --exclude=./out -cf - . | tar -C "$tmp" -xf -
rm -rf "$tmp/src/app/api"
if [ -d "$root/node_modules" ]; then ln -s "$root/node_modules" "$tmp/node_modules"; else (cd "$tmp" && npm ci --no-audit --no-fund >/dev/null); fi
(cd "$tmp" && STATIC_EXPORT=1 NEXT_PUBLIC_BASE_PATH=/app NEXT_TELEMETRY_DISABLED=1 npx next build >/dev/null)
rm -rf "$out" && cp -r "$tmp/out" "$out"
# 3B rejects binary files: drop them (PNG art is for emails only; pages use the SVGs).
find "$out" -type f ! -size 0 -exec sh -c 'grep -Iq . "$1" || { echo "  skipping binary ${1#$2/}"; rm -f "$1"; }' _ {} "$out" \;
echo "web app built into $out ($(du -sh "$out" | cut -f1))"
