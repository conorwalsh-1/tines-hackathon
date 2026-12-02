// Records the headCount demo (pitch/demo-script.md order) against the local 3B stand-in:
// organiser laptop (1280x800) + guest phone (390x844), recorded at the same time, with a caption log.
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2];
const B = 'http://localhost:8787';

(async () => {
  const b = await chromium.launch();
  const t0 = Date.now();
  const org = await b.newContext({ viewport: { width: 1280, height: 800 }, recordVideo: { dir: `${OUT}/org`, size: { width: 1280, height: 800 } } });
  const phone = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, recordVideo: { dir: `${OUT}/phone`, size: { width: 390, height: 844 } } });
  const o = await org.newPage(), g = await phone.newPage();
  const captions = [];
  const say = (text) => { captions.push({ t: (Date.now() - t0) / 1000, text }); console.log(((Date.now() - t0) / 1000).toFixed(1), text); };
  const wait = (ms) => o.waitForTimeout(ms);
  const tab = (name) => o.getByRole('tab', { name }).or(o.getByRole('button', { name, exact: true })).first();
  const step = async (label, fn) => { try { await fn(); } catch (e) { console.log('  ! skipped', label, e.message.split('\n')[0]); } };

  await o.request.post(`${B}/headcount-org`, { data: { action: 'reset_demo', data: { confirm: 'RESET' }, session_token: 'sess_demo' } });

  // Phone starts on Niamh's invite (so a later venue change shows the "Updated" banner).
  await g.goto(`${B}/app#/i/tok_niamh`);
  await o.goto(`${B}/app`);
  say("headCount: invites that collect the money");
  await wait(3000);

  say("Organiser: one tap into the demo, the Christmas party dashboard");
  await o.getByRole('button', { name: /try the (live )?demo/i }).click();
  await wait(4500);

  await step('wizard', async () => {
    say("Creating an event takes seconds, and every theme restyles the invite");
    await o.goto(`${B}/app#/events/new`); await wait(1500);
    const title = o.locator('input').first(); await title.click(); await title.type('Summer BBQ', { delay: 60 }); await wait(600);
    for (const t of ['Black Tie', 'Wedding', 'Birthday', 'Christmas']) {
      const tile = o.getByRole('button', { name: new RegExp(t, 'i') }).first();
      if (await tile.count()) { await tile.click(); await wait(900); }
    }
    await wait(800);
    await o.goto(`${B}/app#/events/evt_xmas`); await wait(2000);
  });

  await step('send oisin', async () => {
    say("Oisín hasn't had his invite yet. One tap to send it");
    await o.getByRole('button', { name: /Send Oisín Walsh's invite/ }).click(); await wait(1800);
    await o.getByRole('dialog').getByRole('button', { name: /send/i }).last().or(o.getByRole('button', { name: /^Send/ }).last()).first().click(); await wait(2500);
  });

  await step('chase', async () => {
    say("Darragh hasn't paid: AI drafts a friendly chase in the party's tone");
    await tab('Chase').click(); await wait(1200);
    await o.getByRole('button', { name: /draft (chase|reminders)/i }).click(); await wait(3000);
    const box = o.locator('textarea').first(); await box.click(); await box.press('End'); await box.type(' See you Friday!', { delay: 50 }); await wait(1000);
    say("Edit, send, and anyone who'd rather a call is on the call list");
    await o.getByRole('button', { name: /^Send \d/ }).click(); await wait(1200);
    await o.getByRole('button', { name: /^Send/ }).last().click(); await wait(2000);
    await o.mouse.wheel(0, 600); await wait(2500);
  });

  await step('guest pays', async () => {
    say("Guest phone: Darragh opens his invite and pays the €25");
    await g.goto(`${B}/app#/i/tok_darragh`); await g.waitForTimeout(3000);
    await g.getByRole('button', { name: /pay €25 now/i }).click(); await g.waitForTimeout(2500);
    say("Test checkout (Stripe-shaped), then paid");
    await g.getByRole('button', { name: /^Pay €/ }).click(); await g.waitForTimeout(4000);
  });

  await step('dashboard flips', async () => {
    say("…and the organiser's dashboard updates: €75 collected");
    await tab('Overview').click(); await o.reload(); await wait(4000);
  });

  await step('cash', async () => {
    say("Niamh paid cash on the night: tick it off, with undo. €125 collected");
    await o.getByRole('button', { name: /Got Niamh Ryan's cash/ }).click(); await wait(4000);
  });

  await step('venues', async () => {
    say("AI venue finder: Google Places + AI ranks the top 5 for 40 people");
    await tab('Venues').click(); await wait(1200);
    await o.getByRole('button', { name: '€€', exact: true }).click(); await wait(500);
    await o.getByRole('button', { name: /find venues/i }).click(); await wait(4000);
    await o.mouse.wheel(0, 400); await wait(1500);
    say("Set the venue: everyone going is told on their own channel");
    await o.getByRole('button', { name: /set venue/i }).nth(1).click(); await wait(1500);
    await o.getByRole('button', { name: /notify|save/i }).last().click(); await wait(3000);
  });

  await step('guest sees update', async () => {
    say("Niamh's invite now shows the update");
    await g.goto(`${B}/app#/i/tok_niamh`); await g.reload(); await g.waitForTimeout(4000);
  });

  await step('outbox', async () => {
    say("Outbox: email, plus SMS and WhatsApp (simulated, Twilio-shaped)");
    await o.mouse.wheel(0, -2000); await tab('Outbox').click(); await wait(5000);
  });

  say("Every step is a Tines 3B workflow");
  await wait(2500);
  const end = (Date.now() - t0) / 1000;
  await org.close(); await phone.close(); await b.close();
  fs.writeFileSync(`${OUT}/captions.json`, JSON.stringify({ end, captions }, null, 1));
  console.log('done', end.toFixed(1), 's');
})();
