# Demo video

Re-records `pitch/demo/headcount-demo.mp4` (organiser laptop + guest phone, side by side, captioned)
against the local 3B stand-in, following `pitch/demo-script.md`.

```bash
bun scripts/web/build.ts "space/headCount API/Web/site"
APP_URL=https://general--smooth-maize.3b.run/app bun scripts/local-3b.ts &
node scripts/demo-video/record.js /tmp/rec          # needs Playwright + Chromium
python3 scripts/demo-video/compose.py /tmp/rec      # needs ffmpeg → /tmp/rec/demo.mp4
```
