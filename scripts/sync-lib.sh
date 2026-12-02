#!/usr/bin/env bash
# Copy the shared backend code (tines/lib) into every headCount step, like 3B's example mirrors its engine.
# Edit tines/lib only, then run this before scripts/space.sh push.
set -euo pipefail
cd "$(dirname "$0")/.."
for step in "space/headCount Guest API/Guest API" "space/headCount Organiser API/Organiser API" "space/headCount Organiser API/Scheduler"; do
  rm -rf "$step/lib" && mkdir -p "$step/lib" && cp tines/lib/*.ts "$step/lib/"
done
echo "lib synced into 3 steps"
