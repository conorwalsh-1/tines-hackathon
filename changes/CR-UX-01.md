# CR-UX-01 — three extra message template variables
From: UX   To: BACKEND   Type: additive
Status: open
Need: the `emails/` templates need three variables that SHARED §9 doesn't list:
- `app_url` — the deployed app's base URL (same as the `APP_URL` env var). Used for the header art image `{{app_url}}/art/<theme>.png` and the digest's dashboard button.
- `login_url` — the organiser's magic link, used only by `magic_link.html`.
- `message_body` — the approved chase draft text, used only by `chase.*.html` and `sms/chase.txt`.
Contract change: none (`contracts/types.ts` has no template variables; this only extends the SHARED §9 list).
Workaround in place: if `app_url` is unset, delete the art `<tr>` row (the email still works without it). If `login_url` is unset, pass the login link as `invite_url` and swap the variable name. For chase, if `message_body` is unset, send the draft as plain text instead of the template.
