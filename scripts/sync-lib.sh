#!/usr/bin/env bash
# Copy the shared backend code (tines/lib) into every headCount step, like 3B's example mirrors its engine.
# Edit tines/lib only, then run this before scripts/space.sh push.
set -euo pipefail
cd "$(dirname "$0")/.."
for step in "space/headCount API/Guest API" "space/headCount API/Organiser API" "space/headCount API/Scheduler" "space/headCount API/Web"; do
  rm -rf "$step/lib" && mkdir -p "$step/lib" && cp tines/lib/*.ts "$step/lib/"
done
echo "lib synced into 4 steps"
