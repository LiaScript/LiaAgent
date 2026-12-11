// Module for debug-harvest.mjs: Codex CLI sessions (~/.codex/sessions/**/*.jsonl). A file belongs to the project
// when its `session_meta` line names the project path as `cwd`; every `token_count` event in the window adds its
// `last_token_usage`. No prices for these models: cost_usd stays null; tool calls are not read.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export async function collect({ projectPath, from, to, home }) {
  const dir = join(home, ".codex", "sessions");
  if (!existsSync(dir)) return null;
  const files = readdirSync(dir, { recursive: true }).filter(name => String(name).endsWith(".jsonl")).map(name => join(dir, String(name)));
  const usage = { source: "codex-session", messages: 0, input: 0, cache_read: 0, cache_write: 0, output: 0, cost_usd: null, tool_calls: 0, tool_errors: 0, compactions: 0, models: [] };
  let matched = false;
  for (const file of files) {
    const lines = readFileSync(file, "utf8").split("\n").filter(Boolean).map(text => { try { return JSON.parse(text); } catch { return null; } }).filter(Boolean);
    const meta = lines.find(line => line.type === "session_meta");
    if (!meta || meta.payload?.cwd !== projectPath) continue;
    matched = true;
    for (const line of lines) {
      if (line.type === "turn_context" && line.payload?.model && !usage.models.includes(line.payload.model)) usage.models.push(line.payload.model);
      if (line.type !== "event_msg" || line.payload?.type !== "token_count") continue;
      const at = new Date(line.timestamp ?? NaN).getTime();
      if (Number.isNaN(at) || at < from.getTime() || at > to.getTime()) continue;
      const last = line.payload.info?.last_token_usage;
      if (!last) continue;
      usage.messages++;
      usage.input += last.input_tokens ?? 0;
      usage.cache_read += last.cached_input_tokens ?? 0;
      usage.cache_write += last.cache_write_input_tokens ?? 0;
      usage.output += last.output_tokens ?? 0;
    }
  }
  return matched ? usage : null;
}
