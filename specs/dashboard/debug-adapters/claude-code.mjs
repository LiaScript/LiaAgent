// Module for debug-harvest.mjs: the Claude Code transcripts of a project (~/.claude/projects/<cwd with every
// non-alphanumeric character as "-">/**/*.jsonl, subagents in subfolders). One API response is written as several
// lines – one content block each (text, tool_use, …), all with the same `message.id` and the same `message.usage` –
// and a block may be streamed twice: usage counts once per message id, tool calls once per `tool_use` block id.
// active_s is the window's time without the waits for the instructor: a response that ends the turn (`stop_reason`
// end_turn), a chat form or a terminal question (AskUserQuestion), each until the next line; reads_observed are the
// Read calls with the size of their results.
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
  const toolUses = new Set(), reads = new Map(), resultBytes = new Map();
  const moments = [];
  let toolErrors = 0, compactions = 0;
  const prefix = projectPath.replace(/\/+$/, "") + "/";
  for (const file of files) {
    for (const text of readFileSync(file, "utf8").split("\n")) {
      if (!text.trim()) continue;
      let line;
      try { line = JSON.parse(text); } catch { continue; }
      if (!inWindow(line)) continue;
      const message = line.message ?? {};
      const asks = line.type === "assistant" && Array.isArray(message.content) && message.content.some(block => block?.type === "tool_use" && (block.name === "AskUserQuestion" || (/chat$/.test(block.name ?? "") && (Array.isArray(block.input?.inputs) || block.input?.wait === true))));
      moments.push({ at: new Date(line.timestamp).getTime(), waiting: asks || (line.type === "assistant" && message.stop_reason === "end_turn") });
      if (line.type === "assistant" && message.usage && message.model !== "<synthetic>" && message.id) {
        if (!messages.has(message.id)) messages.set(message.id, message);
        if (Array.isArray(message.content)) message.content.filter(block => block?.type === "tool_use").forEach((block, i) => {
          const id = block.id ?? `${message.id}#${i}`;
          toolUses.add(id);
          const path = block.name === "Read" ? block.input?.file_path : null;
          if (typeof path === "string") reads.set(id, path.startsWith(prefix) ? path.slice(prefix.length) : path);
        });
      }
      if (line.type === "user") {
        if (line.isCompactSummary === true) compactions++;
        if (Array.isArray(message.content)) for (const block of message.content) {
          if (block?.type !== "tool_result") continue;
          if (block.is_error === true) toolErrors++;
          const body = block.content;
          const bodyText = typeof body === "string" ? body : Array.isArray(body) ? body.map(part => part?.text ?? "").join("") : "";
          resultBytes.set(block.tool_use_id, Buffer.byteLength(bodyText));
        }
      }
    }
  }
  moments.sort((a, b) => a.at - b.at);
  let active = 0, waits = 0;
  for (let i = 1; i < moments.length; i++) { if (moments[i - 1].waiting) waits++; else active += moments[i].at - moments[i - 1].at; }
  const observed = new Map();
  for (const [id, file] of reads) {
    const entry = observed.get(file) ?? { file, bytes: 0, times: 0 };
    entry.times++;
    entry.bytes += resultBytes.get(id) ?? 0;
    observed.set(file, entry);
  }
  const readsObserved = [...observed.values()];
  const usage = { source: "claude-code-transcript", messages: messages.size, input: 0, cache_read: 0, cache_write: 0, output: 0, cost_usd: 0, tool_calls: toolUses.size, tool_errors: toolErrors, compactions, models: [], active_s: Math.round(active / 1000), waits, reads_observed: readsObserved, read_bytes_observed: readsObserved.reduce((n, read) => n + read.bytes, 0) };
  for (const message of messages.values()) {
    const u = message.usage;
    const write = u.cache_creation_input_tokens ?? 0;
    const write5m = u.cache_creation?.ephemeral_5m_input_tokens ?? 0;
    usage.input += u.input_tokens ?? 0;
    usage.cache_read += u.cache_read_input_tokens ?? 0;
    usage.cache_write += write;
    usage.output += u.output_tokens ?? 0;
    usage.cost_usd += priceOf({ input: u.input_tokens ?? 0, cache_write_1h: write - write5m, cache_write_5m: write5m, cache_read: u.cache_read_input_tokens ?? 0, output: u.output_tokens ?? 0 }, message.model, prices);
    if (message.model && !usage.models.includes(message.model)) usage.models.push(message.model);
  }
  usage.cost_usd = Math.round(usage.cost_usd * 10000) / 10000;
  return usage;
}
