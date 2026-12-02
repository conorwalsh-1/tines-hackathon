#!/usr/bin/env bash
# Copy the shared backend code (tines/lib) into every RSVPay step, like 3B's example mirrors its engine.
# Edit tines/lib only, then run this before scripts/space.sh push.
set -euo pipefail
cd "$(dirname "$0")/.."
for step in "space/RSVPay Guest API/Guest API" "space/RSVPay Organiser API/Organiser API" "space/RSVPay Organiser API/Scheduler"; do
  rm -rf "$step/lib" && mkdir -p "$step/lib" && cp tines/lib/*.ts "$step/lib/"
done
echo "lib synced into 3 steps"
