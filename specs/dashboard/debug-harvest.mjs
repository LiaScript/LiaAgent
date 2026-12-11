#!/usr/bin/env node
// Debug mode (data/debug-mode.md): fills `usage` of the debug records – exact tokens, cost and tool counts – from
// the harness logs on this computer. No agent can read its own token use while it works; the logs can be joined
// afterwards by project path and the record's time window [started, finished]. One adapter per harness
// (debug-adapters/*.mjs): Claude Code transcripts, Codex sessions; opencode and Cline report "not supported yet",
// a harness without an adapter file likewise – one such record never stops the run.
// A stub that was never finished and is older than two hours is marked `abandoned` – a finding of its own.
// Developer tool: never part of the course dialog.
//
//   node specs/dashboard/debug-harvest.mjs [<project> …] [--since <timestamp>] [--home <dir>]
//   (default project: the current folder; prints one line per record it changed)
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { resolve, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { currentDate, parseTimestamp } from "./now.mjs";

export { prices, priceOf } from "./debug-prices.mjs";
import { prices } from "./debug-prices.mjs";
export const ABANDONED_AFTER_MS = 2 * 60 * 60 * 1000;
const utc = date => date.toISOString().replace(/\.\d{3}Z$/, "Z");

const adapters = {};
async function adapter(name) {
  if (!adapters[name]) {
    try { adapters[name] = (await import(`./debug-adapters/${name}.mjs`)).collect; }
    catch (error) {
      if (error.code !== "ERR_MODULE_NOT_FOUND") throw error;
      adapters[name] = async () => ({ unsupported: `${name}: no adapter yet (debug-adapters/${name}.mjs) – tokens stay empty for this record` });
    }
  }
  return adapters[name];
}

// The records of debug/ in one project: parsed, with their files; broken files are skipped and listed.
export function readRecords(projectDir) {
  const dir = resolve(projectDir, "debug");
  const records = [], skipped = [];
  if (!existsSync(dir)) return { records, skipped };
  for (const name of readdirSync(dir).filter(item => item.endsWith(".json")).sort()) {
    const file = join(dir, name);
    try {
      const record = JSON.parse(readFileSync(file, "utf8"));
      if (record?.schema !== "liaagent-debug/1") { skipped.push({ file, why: `schema ${JSON.stringify(record?.schema)} – this tool reads liaagent-debug/1` }); continue; }
      records.push({ file, record });
    } catch (error) { skipped.push({ file, why: `not valid JSON (${error.message})` }); }
  }
  return { records, skipped };
}

export async function harvest(projectDirs, { home = homedir(), now = currentDate(), since = null } = {}) {
  const result = { updated: [], abandoned: [], unsupported: [], skipped: [] };
  for (const projectDir of projectDirs) {
    const { records, skipped } = readRecords(projectDir);
    result.skipped.push(...skipped.map(item => `${item.file}: ${item.why}`));
    for (const { file, record } of records) {
      const started = new Date(record.started);
      if (since && started.getTime() < since.getTime()) continue;
      if (record.finished === null) {
        if (!record.abandoned && now.getTime() - started.getTime() > ABANDONED_AFTER_MS) {
          record.abandoned = true;
          writeFileSync(file, JSON.stringify(record, null, 2) + "\n");
          result.abandoned.push(file);
        }
        continue;
      }
      if (record.usage !== null) continue;
      const names = record.harness === "other" ? ["claude-code", "codex"] : [record.harness];
      let usage = null, note = null;
      for (const name of names) {
        const found = await (await adapter(name))({ projectPath: record.project.path, from: started, to: new Date(record.finished), home, prices });
        if (found?.unsupported) { note = found.unsupported; break; }
        if (found) { usage = found; break; }
      }
      if (note) { result.unsupported.push(`${file}: ${note}`); continue; }
      if (!usage) { result.skipped.push(`${file}: no ${names.join("/")} logs for ${record.project.path} between ${record.started} and ${record.finished}`); continue; }
      record.usage = { ...usage, harvested_at: utc(now) };
      writeFileSync(file, JSON.stringify(record, null, 2) + "\n");
      result.updated.push(file);
    }
  }
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const option = name => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
  const projects = args.filter((arg, i) => !arg.startsWith("--") && !(i > 0 && ["--since", "--home"].includes(args[i - 1])));
  try {
    const result = await harvest((projects.length ? projects : ["."]).map(path => resolve(path)), { home: option("home") ? resolve(option("home")) : homedir(), since: option("since") ? parseTimestamp(option("since")) : null });
    console.log(`updated ${result.updated.length} · abandoned ${result.abandoned.length} · unsupported ${result.unsupported.length} · skipped ${result.skipped.length}`);
    for (const file of result.updated) {
      const { usage } = JSON.parse(readFileSync(file, "utf8"));
      console.log(`${relative(process.cwd(), file)}: ${usage.source}, ${usage.messages} message${usage.messages === 1 ? "" : "s"}, ${usage.cost_usd === null ? "cost unknown" : `${usage.cost_usd} USD`}, ${usage.input + usage.cache_read + usage.cache_write} in / ${usage.output} out`);
    }
    for (const file of result.abandoned) console.log(`${relative(process.cwd(), file)}: abandoned (no finish within two hours)`);
    for (const line of [...result.unsupported, ...result.skipped]) console.log(line);
  } catch (error) {
    console.error(`debug-harvest: ${error.message}`);
    process.exit(2);
  }
}
