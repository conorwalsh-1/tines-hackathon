import { readdir } from "node:fs/promises";
import type { DemoState } from "./types";
import { applyCommand, type Command } from "./commands";
import { buildSeed } from "./seed";

const COMMANDS = "/storage/onboarding/commands";

// The state is the seed with every accepted command replayed in name order. Each command is its own
// new file, so overlapping commands never rewrite the same file and none of them can be lost.
export async function loadState(): Promise<DemoState> {
  const names = (await readdir(COMMANDS).catch(() => [] as string[]))
    .filter((name) => name.endsWith(".json"))
    .sort();
  let state = buildSeed();
  for (const name of names) {
    const cmd = JSON.parse(await Bun.file(`${COMMANDS}/${name}`).text()) as Command;
    if (cmd.commandType === "RESET_DEMO") state = buildSeed();
    else applyCommand(state, cmd);
  }
  return state;
}

export async function recordCommand(cmd: Command): Promise<void> {
  const id = cmd.commandId.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 100);
  await Bun.write(`${COMMANDS}/${String(Date.now()).padStart(15, "0")}-${id}.json`, JSON.stringify(cmd));
}
