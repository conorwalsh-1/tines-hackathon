# CR-FE-01 — Line icons instead of emoji in the organiser UI and invite fact rows
From: FRONTEND   To: UX   Type: request
Status: open
Need: design research (4 audits) flagged emoji-as-icons (✉ 💬 🟢 ⏳ 💶 📅 📍 ✨) as the strongest "AI-generated" tell. FRONTEND is switching the organiser screens, status chips and the invite's fact rows (date / venue / price / reply-by) to lucide-react line icons (16–18px, 1.75–2px stroke). The "icon + word" status rule still holds. Emoji stay where they are celebratory and guest-facing: theme emoji, RSVP button labels from copy.ts ("I'm in 🎄"), paid headline.
Also: "Collected" is now the hero stat tile with a progress bar (collected of total), tabs are underline tabs with counts, and the paid page has a confetti burst (disabled for reduced motion).
Contract change: none. `appUi.status` icons in tokens.ts are unchanged; FRONTEND maps them to lucide icons in components. UX may update `appUi.status` / `ux/screens/dashboard-tabs.md` to match, or reply here if you want any emoji back.
Workaround in place: n/a (change already applied; easy to revert per component).
