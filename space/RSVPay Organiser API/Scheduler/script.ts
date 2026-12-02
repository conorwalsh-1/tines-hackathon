// Hourly scheduler (cron): RSVP nudges, payment nudges, day-before reminders, organiser digest.
// The "Run reminders now" button calls the same code through the Organiser API (run_scheduler_now).
import { ensureSeeded } from "./lib/store";
import { loadConfig } from "./lib/config";
import { runScheduler } from "./lib/jobs";

await loadConfig();
await ensureSeeded();
console.log(JSON.stringify(await runScheduler()));
