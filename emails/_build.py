#!/usr/bin/env python3
"""Generates emails/<type>.<theme>.html and emails/sms/<type>.txt.
Edit the copy here, then run: python3 emails/_build.py
Variables are {{name}} from SHARED §9 (+ app_url, login_url, message_body from CR-UX-01)."""
from pathlib import Path

OUT = Path(__file__).parent
THEMES = {
    "christmas": dict(bg="#FBF7F0", surface="#FFFFFF", primary="#8B1E2D", on="#FFFFFF", text="#1E1E1E", muted="#5E5E5E", line="#E9E1D3",
                      head="'Mountains of Christmas'", gfont="Mountains+of+Christmas:wght@700", body="Lora, Georgia, 'Times New Roman', serif", emoji="🎄"),
    "black_tie": dict(bg="#0B0B0B", surface="#161616", primary="#C9A227", on="#0B0B0B", text="#F5F1E8", muted="#B8B2A6", line="#2A2A2A",
                      head="'Playfair Display'", gfont="Playfair+Display:wght@700", body="Inter, Helvetica, Arial, sans-serif", emoji="🥂"),
    "wedding":   dict(bg="#FFFDFB", surface="#FFFFFF", primary="#5F7151", on="#FFFFFF", text="#2E2E2E", muted="#5C5C5C", line="#F4E1DC",
                      head="'Cormorant Garamond'", gfont="Cormorant+Garamond:wght@700", body="Lato, Helvetica, Arial, sans-serif", emoji="💍"),
    "birthday":  dict(bg="#FFF8E7", surface="#FFFFFF", primary="#540D6E", on="#FFFFFF", text="#1F1235", muted="#5B4F66", line="#FFE3A3",
                      head="Fredoka", gfont="Fredoka:wght@600", body="Nunito, Helvetica, Arial, sans-serif", emoji="🎉"),
}

def by_theme(c, b, w, bd):
    return {"christmas": c, "black_tie": b, "wedding": w, "birthday": bd}

FACTS = ("📅 {{event_date_pretty}} · {{event_time_pretty}}<br>"
         "📍 <a href=\"{{maps_url}}\" style=\"color:inherit\">{{venue_name}}</a>, {{venue_address}}")

# type -> subject (per theme), headline, paragraphs (per theme or shared), button (label, url var), sms
T = {
 "invite": dict(
    subject=by_theme("🎄 You're invited: {{event_title}}", "Invitation: {{event_title}}", "Please join us: {{event_title}}", "🎉 You're invited to {{event_title}}!"),
    head=by_theme("You're invited, {{guest_first_name}}!", "{{guest_first_name}}, you are cordially invited", "{{guest_first_name}}, please join us", "{{guest_first_name}}, you're invited! 🎉"),
    paras=by_theme(
        ["{{organiser_name}} is throwing <strong>{{event_title}}</strong> and you're on the list.", FACTS, "Tap below to say if you can make it. It takes ten seconds."],
        ["{{organiser_name}} requests the pleasure of your company at <strong>{{event_title}}</strong>.", FACTS, "Kindly reply by {{deadline_pretty}}."],
        ["{{organiser_name}} would love you to celebrate <strong>{{event_title}}</strong> with them.", FACTS, "Please let us know by {{deadline_pretty}}."],
        ["{{organiser_name}} is having a party: <strong>{{event_title}}</strong>!", FACTS, "Say yes (or no) in one tap 👇"]),
    button=("RSVP now", "invite_url"),
    note="Reply by {{deadline_pretty}}. Your link is personal, so please don't forward it.",
    sms="{{organiser_name}} invited you to {{event_title}} on {{event_date_pretty}} at {{venue_name}}. RSVP here: {{invite_url}}"),
 "rsvp_confirm": dict(
    subject=by_theme("You're in! {{event_title}} 🎄", "Your reply: {{event_title}}", "Thank you for your reply: {{event_title}}", "You're in! 🎉 {{event_title}}"),
    head=by_theme("Brilliant, see you there!", "Your reply has been received", "Thank you, {{guest_first_name}}", "Woohoo, see you there!"),
    paras=["We've let {{organiser_name}} know.", FACTS, "Need to change anything? Your invite link always works."],
    button=("View my invite", "invite_url"),
    note="We'll send a reminder the day before.",
    sms="Thanks {{guest_first_name}}! Your reply for {{event_title}} is saved. Change it any time: {{invite_url}}"),
 "payment_receipt": dict(
    subject=by_theme("Paid ✓ {{event_title}}", "Receipt: {{event_title}}", "Receipt: {{event_title}}", "Paid ✓ {{event_title}} 🎉"),
    head=by_theme("You're paid up, {{guest_first_name}}!", "Payment received", "Thank you, {{guest_first_name}}", "You're paid up! 🎉"),
    paras=["We received <strong>{{amount_pretty}}</strong> for <strong>{{event_title}}</strong>.", FACTS, "Nothing else to do. Just turn up."],
    button=("Add to calendar", "calendar_url"),
    note="This was a test-mode payment in the headCount demo. No real money moved.",
    sms="Paid ✓ {{amount_pretty}} for {{event_title}}. See you on {{event_date_pretty}}! {{invite_url}}"),
 "rsvp_nudge": dict(
    subject=by_theme("Can you make it? {{event_title}}", "Reminder: kindly reply by {{deadline_pretty}}", "A gentle reminder: {{event_title}}", "Are you coming? {{event_title}}"),
    head=by_theme("Quick one, {{guest_first_name}}", "A gentle reminder", "A gentle reminder", "Quick one, {{guest_first_name}}!"),
    paras=["{{organiser_name}} is finalising numbers for <strong>{{event_title}}</strong>. Replies close on {{deadline_pretty}}.", FACTS],
    button=("Reply now", "invite_url"),
    note="Yes, no or maybe all help {{organiser_name}} plan.",
    sms="Hi {{guest_first_name}}, can you make {{event_title}} on {{event_date_pretty}}? Replies close {{deadline_pretty}}: {{invite_url}}"),
 "payment_nudge": dict(
    subject=by_theme("{{amount_pretty}} to go for {{event_title}}", "Your contribution: {{event_title}}", "A small note about {{event_title}}", "{{amount_pretty}} to go for {{event_title}}"),
    head=by_theme("{{amount_pretty}} to go", "A brief note", "A small note", "{{amount_pretty}} to go"),
    paras=["You're down as going to <strong>{{event_title}}</strong>. Your {{amount_pretty}} is still open.",
           "Pay online in a few taps, or tell {{organiser_name}} you'll bring cash. Either is fine."],
    button=("Pay {{amount_pretty}}", "pay_url"),
    note="Already sorted? Ignore this, and sorry for the nudge.",
    sms="Hi {{guest_first_name}}, {{amount_pretty}} to go for {{event_title}}. Pay here or tell {{organiser_name}} you'll bring cash: {{pay_url}}"),
 "event_reminder": dict(
    subject=by_theme("Tomorrow! {{event_title}} 🎄", "Tomorrow: {{event_title}}", "Tomorrow: {{event_title}}", "Tomorrow! {{event_title}} 🎉"),
    head=by_theme("See you tomorrow!", "Until tomorrow evening", "See you tomorrow", "It's tomorrow! 🎉"),
    paras=[FACTS, "Running late or can't make it? Let {{organiser_name}} know through your invite."],
    button=("Get directions", "maps_url"),
    note="",
    sms="Tomorrow: {{event_title}}, {{event_time_pretty}} at {{venue_name}}. Directions: {{maps_url}}"),
 "event_update": dict(
    subject=by_theme("Update: {{event_title}}", "Updated details: {{event_title}}", "An update about {{event_title}}", "Update: {{event_title}}"),
    head=by_theme("Heads up, something's changed", "Please note an update", "A small change", "Heads up, something's changed!"),
    paras=["<strong>{{change_summary}}</strong>", FACTS, "Your reply still stands. Change it on your invite if you need to."],
    button=("See the details", "invite_url"),
    note="",
    sms="Update for {{event_title}}: {{change_summary}} Details: {{invite_url}}"),
 "poll_open": dict(
    subject=by_theme("Quick vote: {{poll_question}}", "Your view requested: {{poll_question}}", "Help us decide: {{poll_question}}", "Quick vote! {{poll_question}}"),
    head=by_theme("Help pick the plan", "Your view is requested", "Help us decide", "Help pick the plan!"),
    paras=["{{organiser_name}} wants your vote for <strong>{{event_title}}</strong>:", "<strong>{{poll_question}}</strong>", "Tick everything that works for you."],
    button=("Vote now", "invite_url"),
    note="",
    sms="{{organiser_name}} asks: {{poll_question}} Vote for {{event_title}} here: {{invite_url}}"),
 "poll_result": dict(
    subject=by_theme("It's decided: {{poll_winner}}", "Decided: {{poll_winner}}", "It's decided: {{poll_winner}}", "It's decided: {{poll_winner}} 🎉"),
    head=by_theme("The votes are in", "The result", "The votes are in", "The votes are in!"),
    paras=["<strong>{{poll_question}}</strong>", "Winner: <strong>{{poll_winner}}</strong>", FACTS],
    button=("See the details", "invite_url"),
    note="",
    sms="Votes are in for {{event_title}}: {{poll_winner}}. Details: {{invite_url}}"),
 "chase": dict(
    subject=by_theme("Quick one about {{event_title}}", "{{event_title}}", "A note about {{event_title}}", "Quick one about {{event_title}}"),
    head=by_theme("Hi {{guest_first_name}}", "Dear {{guest_first_name}}", "Dear {{guest_first_name}}", "Hey {{guest_first_name}}!"),
    paras=["{{message_body}}"],
    button=("Open my invite", "invite_url"),
    note="Sent by {{organiser_name}} with headCount.",
    sms="{{message_body}} {{invite_url}}"),
 "organiser_digest": dict(
    subject=by_theme("Today: {{event_title}}", "Today: {{event_title}}", "Today: {{event_title}}", "Today: {{event_title}}"),
    head=by_theme("Your daily update", "Your daily update", "Your daily update", "Your daily update"),
    paras=["Here's where <strong>{{event_title}}</strong> stands:", "{{digest_html}}"],
    button=("Open dashboard", "{{app_url}}/dashboard"),
    note="You get this once a day while invites are open.",
    sms=None),
}
# magic_link has no event theme: one neutral file.
MAGIC = dict(subject="Your headCount login link", head="Log in to headCount",
             paras=["Tap the button to log in. The link works for 15 minutes, once."],
             button=("Log in", "login_url"), note="Didn't ask for this? You can ignore this email.")

def strip(s):
    import re
    return re.sub(r"<[^>]+>", "", s.replace("<br>", "\n"))

def html(subject, head, paras, button, note, t, art):
    label, var = button
    href = var if var.startswith("{{") else "{{" + var + "}}"
    ps = "".join(f'<p style="margin:0 0 16px;font-size:16px;line-height:24px;color:{t["text"]}">{p}</p>' for p in paras)
    note_html = f'<p style="margin:16px 0 0;font-size:13px;line-height:20px;color:{t["muted"]}">{note}</p>' if note else ""
    art_row = (f'<tr><td><img src="{{{{app_url}}}}/art/{art}.png" width="600" alt="" style="display:block;width:100%;max-width:600px;height:auto;border:0"></td></tr>' if art else "")
    plain = "\n\n".join([strip(head)] + [strip(p) for p in paras] + [f"{label}: {href}", strip(note)]).strip()
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{subject}</title>
<link href="https://fonts.googleapis.com/css2?family={t['gfont']}&display=swap" rel="stylesheet">
</head>
<!-- PLAIN TEXT FALLBACK
{plain}
-->
<body style="margin:0;padding:0;background:{t['bg']}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:{t['bg']}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:{t['surface']};border:1px solid {t['line']};border-radius:12px;overflow:hidden">
{art_row}
<tr><td style="padding:32px 32px 8px;font-family:{t['body']}">
<h1 style="margin:0 0 20px;font-family:{t['head']},{t['body']};font-size:30px;line-height:36px;color:{t['text']}">{head}</h1>
{ps}
</td></tr>
<tr><td align="center" style="padding:8px 32px 32px;font-family:{t['body']}">
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:8px;background:{t['primary']}">
<a href="{href}" style="display:inline-block;padding:16px 40px;font-family:{t['body']};font-size:18px;font-weight:bold;color:{t['on']};text-decoration:none;border-radius:8px">{label}</a>
</td></tr></table>
{note_html}
</td></tr>
</table>
<p style="margin:16px 0 0;font-family:{t['body']};font-size:12px;color:{t['muted']}">Sent with headCount · invites that collect the money</p>
</td></tr></table>
</body></html>
"""

def sms(s):
    assert len(s) <= 300, s
    return s + "\n"

for typ, d in T.items():
    for th, t in THEMES.items():
        paras = d["paras"][th] if isinstance(d["paras"], dict) else d["paras"]
        (OUT / f"{typ}.{th}.html").write_text(html(d["subject"][th], d["head"][th], paras, d["button"], d["note"], t, th))
    if d["sms"]:
        (OUT / "sms" / f"{typ}.txt").write_text(sms(d["sms"]))

neutral = dict(bg="#F7F7F8", surface="#FFFFFF", primary="#1F2937", on="#FFFFFF", text="#111827", muted="#6B7280", line="#E5E7EB",
               head="Inter", gfont="Inter:wght@700", body="Inter, Helvetica, Arial, sans-serif")
(OUT / "magic_link.html").write_text(html(MAGIC["subject"], MAGIC["head"], MAGIC["paras"], MAGIC["button"], MAGIC["note"], neutral, None))

# subjects table for the README
with open(OUT / "subjects.md", "w") as f:
    f.write("| Type | Christmas | Black Tie | Wedding | Birthday |\n|---|---|---|---|---|\n")
    for typ, d in T.items():
        f.write(f"| `{typ}` | " + " | ".join(d["subject"][th] for th in THEMES) + " |\n")
    f.write(f"| `magic_link` | {MAGIC['subject']} (neutral, one file) | | | |\n")
print("ok")
