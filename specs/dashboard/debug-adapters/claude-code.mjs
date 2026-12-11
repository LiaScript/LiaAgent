// Module for debug-harvest.mjs: the Claude Code transcripts of a project (~/.claude/projects/<cwd with every
// non-alphanumeric character as "-">/**/*.jsonl, subagents in subfolders). Assistant messages carry
// `message.usage` per API response and may be written twice (streaming) – deduplicated by `message.id`.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { priceOf } from "../debug-prices.mjs";

export const mangledPath = path => path.replace(/[^a-zA-Z0-9]/g, "-");

export async function collect({ projectPath, from, to, home, prices }) {
  const dir = join(home, ".claude", "projects", mangledPath(projectPath));
  if (!existsSync(dir)) return null;
  const files = readdirSync(dir, { recursive: true }).filter(name => String(name).endsWith(".jsonl")).map(name => join(dir, String(name)));
  if (!files.length) return null;
  const inWindow = line => { const at = line.timestamp ? new Date(line.timestamp).getTime() : NaN; return !Number.isNaN(at) && at >= from.getTime() && at <= to.getTime(); };
  const messages = new Map();
  let toolErrors = 0, compactions = 0;
  for (const file of files) {
    for (const text of readFileSync(file, "utf8").split("\n")) {
      if (!text.trim()) continue;
      let line;
      try { line = JSON.parse(text); } catch { continue; }
      if (!inWindow(line)) continue;
      const message = line.message ?? {};
      if (line.type === "assistant" && message.usage && message.model !== "<synthetic>" && message.id && !messages.has(message.id)) messages.set(message.id, message);
      if (line.type === "user") {
        if (line.isCompactSummary === true) compactions++;
        if (Array.isArray(message.content)) toolErrors += message.content.filter(block => block?.type === "tool_result" && block.is_error === true).length;
      }
    }
  }
  const usage = { source: "claude-code-transcript", messages: messages.size, input: 0, cache_read: 0, cache_write: 0, output: 0, cost_usd: 0, tool_calls: 0, tool_errors: toolErrors, compactions, models: [] };
  for (const message of messages.values()) {
    const u = message.usage;
    const write = u.cache_creation_input_tokens ?? 0;
    const write5m = u.cache_creation?.ephemeral_5m_input_tokens ?? 0;
    usage.input += u.input_tokens ?? 0;
    usage.cache_read += u.cache_read_input_tokens ?? 0;
    usage.cache_write += write;
    usage.output += u.output_tokens ?? 0;
    usage.cost_usd += priceOf({ input: u.input_tokens ?? 0, cache_write_1h: write - write5m, cache_write_5m: write5m, cache_read: u.cache_read_input_tokens ?? 0, output: u.output_tokens ?? 0 }, message.model, prices);
    usage.tool_calls += Array.isArray(message.content) ? message.content.filter(block => block?.type === "tool_use").length : 0;
    if (message.model && !usage.models.includes(message.model)) usage.models.push(message.model);
  }
  usage.cost_usd = Math.round(usage.cost_usd * 10000) / 10000;
  return usage;
}
