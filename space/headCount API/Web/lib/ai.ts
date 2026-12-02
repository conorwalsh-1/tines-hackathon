// Optional LLM call. Returns null when no key is configured or anything fails, so every
// caller has a deterministic fallback and the demo never depends on the model.
import { setting } from "./config";

export async function askJson<T>(prompt: string, timeoutMs = 15_000): Promise<T | null> {
  const key = setting("ANTHROPIC_API_KEY");
  if (!key) return null;
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", signal: AbortSignal.timeout(timeoutMs),
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: setting("ANTHROPIC_MODEL") ?? "claude-haiku-5-5", max_tokens: 1500,
        messages: [{ role: "user", content: `${prompt}\n\nReply with JSON only, no prose, no code fences.` }],
      }),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { content?: { type: string; text?: string }[] };
    const text = j.content?.find((c) => c.type === "text")?.text ?? "";
    const start = text.search(/[[{]/);
    return start === -1 ? null : (JSON.parse(text.slice(start)) as T);
  } catch {
    return null;
  }
}
