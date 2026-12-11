#!/usr/bin/env node
// Debug mode (data/debug-mode.md): condenses the debug records of one or many projects to one table – per agent
// and task the runs, the share that finished, duration (median, P95), cost per run and per successful run,
// tokens, how much was read and how much of it was not needed, the most frequent struggle tags with where they
// occurred, the instructors' ratings, abandoned runs and outliers. Markdown for people, JSON for the later
// analysis agent (docs/debug-mode.md). Read-only developer tool: never part of the course dialog.
//
//   node specs/dashboard/debug-summary.mjs [<project> …] [--json <file>] [--md <file>] [--since <timestamp>]
//   (default project: the current folder; without --json/--md the Markdown goes to stdout)
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readRecords } from "./debug-harvest.mjs";
import { parseTimestamp } from "./now.mjs";

// The records of several projects as {file, record}; broken files and other schema versions are skipped.
export function loadRecords(projectDirs, { since = null } = {}) {
  const records = [], skipped = [];
  for (const dir of projectDirs) {
    const found = readRecords(dir);
    records.push(...found.records.filter(item => !since || new Date(item.record.started).getTime() >= since.getTime()));
    skipped.push(...found.skipped);
  }
  return { records, skipped };
}

const round = (value, digits = 2) => value === null ? null : Math.round(value * 10 ** digits) / 10 ** digits;
const sorted = values => values.filter(value => typeof value === "number" && !Number.isNaN(value)).sort((a, b) => a - b);
export function median(values) { const list = sorted(values); if (!list.length) return null; const mid = Math.floor(list.length / 2); return list.length % 2 ? list[mid] : (list[mid - 1] + list[mid]) / 2; }
export function p95(values) { const list = sorted(values); return list.length ? list[Math.ceil(0.95 * list.length) - 1] : null; }
const sum = values => values.reduce((total, value) => total + (value ?? 0), 0);
const tokensOf = usage => usage ? (usage.input ?? 0) + (usage.cache_read ?? 0) + (usage.cache_write ?? 0) + (usage.output ?? 0) : null;

// Tags with their count, their most frequent place and the tasks they came from.
function tagTable(items) {
  const byTag = new Map();
  for (const { record } of items) for (const struggle of record.struggles ?? []) {
    const entry = byTag.get(struggle.tag) ?? { tag: struggle.tag, n: 0, where: new Map(), tasks: new Set() };
    entry.n++; entry.where.set(struggle.where, (entry.where.get(struggle.where) ?? 0) + 1); entry.tasks.add(`${record.agent}/${record.task}`);
    byTag.set(struggle.tag, entry);
  }
  return [...byTag.values()].sort((a, b) => b.n - a.n || a.tag.localeCompare(b.tag)).map(entry => ({ tag: entry.tag, n: entry.n, where: [...entry.where.entries()].sort((a, b) => b[1] - a[1])[0][0], tasks: [...entry.tasks].sort() }));
}

export function summarize(items) {
  const groups = new Map();
  for (const item of items) { const key = `${item.record.agent}/${item.record.task}`; groups.set(key, [...(groups.get(key) ?? []), item]); }
  const outliers = [];
  const byTask = [...groups.entries()].sort().map(([key, list]) => {
    const [agent, task] = key.split("/");
    const records = list.map(item => item.record);
    const done = records.filter(record => record.outcome === "done").length;
    const durations = records.map(record => record.duration_s);
    const costs = records.map(record => record.usage?.cost_usd ?? null);
    const priced = costs.filter(value => typeof value === "number");
    const reads = records.flatMap(record => record.reads ?? []);
    const ratings = { good: 0, bad: 0, unclear: 0, none: 0 };
    for (const record of records) ratings[record.rating?.value ?? "none"] = (ratings[record.rating?.value ?? "none"] ?? 0) + 1;
    const medianDuration = median(durations), medianCost = median(priced);
    if (records.length >= 3) for (const { file, record } of list) {
      const why = [];
      if (medianDuration && record.duration_s > 2 * medianDuration) why.push(`duration ${record.duration_s} s > 2 × median ${medianDuration} s`);
      if (medianCost && typeof record.usage?.cost_usd === "number" && record.usage.cost_usd > 2 * medianCost) why.push(`cost ${record.usage.cost_usd} USD > 2 × median ${medianCost} USD`);
      if (why.length) outliers.push({ file, why: why.join("; ") });
    }
    return {
      agent, task, runs: records.length, done, done_rate: round(done / records.length),
      duration_s: { median: medianDuration, p95: p95(durations) },
      active_s: { median: median(records.map(record => record.usage?.active_s)) },
      cost_usd: { per_run: priced.length ? round(sum(priced) / priced.length) : null, per_done: priced.length && done ? round(sum(priced) / done) : null },
      tokens: { per_run: priced.length || records.some(record => record.usage) ? round(sum(records.map(record => tokensOf(record.usage))) / records.filter(record => record.usage).length, 0) : null },
      read_bytes: { median: median(records.map(record => record.usage?.read_bytes_observed ?? record.read_bytes_total)) },
      needed_no_rate: reads.length ? round(reads.filter(read => read.needed === "no").length / reads.length) : null,
      top_tags: tagTable(list).slice(0, 3).map(({ tag, n, where }) => ({ tag, n, where })),
      ratings
    };
  });
  return { total: items.length, abandoned: items.filter(item => item.record.abandoned).length, byTask, tags: tagTable(items), outliers };
}

const show = (value, unit = "") => value === null || value === undefined ? "–" : `${value}${unit}`;
export function renderMarkdown(summary) {
  const lines = [`# Debug summary`, "", `${summary.total} record${summary.total === 1 ? "" : "s"} · abandoned ${summary.abandoned}`, "", "## Per task", "",
    "| agent | task | runs | done | done rate | duration median / P95 | cost per run / per done (USD) | tokens per run | read kB median | needed: no | 👍 / 👎 / ❓ | top struggles |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|"];
  for (const row of summary.byTask) lines.push(`| ${row.agent} | ${row.task} | ${row.runs} | ${row.done} | ${show(row.done_rate)} | ${show(row.duration_s.median, " s")} / ${show(row.duration_s.p95, " s")}${row.active_s.median === null ? "" : ` · active ${row.active_s.median} s`} | ${show(row.cost_usd.per_run)} / ${show(row.cost_usd.per_done)} | ${show(row.tokens.per_run)} | ${row.read_bytes.median === null ? "–" : Math.round(row.read_bytes.median / 1000)} | ${show(row.needed_no_rate)} | ${row.ratings.good} / ${row.ratings.bad} / ${row.ratings.unclear} | ${row.top_tags.map(item => `${item.tag} ×${item.n}`).join(", ") || "–"} |`);
  lines.push("", "## Struggles", "", "| tag | n | most often at | tasks |", "|---|---|---|---|");
  for (const tag of summary.tags) lines.push(`| ${tag.tag} | ${tag.n} | ${tag.where} | ${tag.tasks.join(", ")} |`);
  if (!summary.tags.length) lines.push("| – | 0 | | |");
  lines.push("", "## Outliers", "");
  lines.push(...(summary.outliers.length ? summary.outliers.map(item => `- ${item.file}: ${item.why}`) : ["none (needs at least 3 runs of a task)"]));
  if (summary.skipped?.length) lines.push("", `skipped: ${summary.skipped.length} (${summary.skipped.map(item => `${item.file}: ${item.why}`).join("; ")})`);
  return lines.join("\n") + "\n";
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const option = name => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
  const projects = args.filter((arg, i) => !arg.startsWith("--") && !(i > 0 && ["--json", "--md", "--since"].includes(args[i - 1])));
  try {
    const { records, skipped } = loadRecords((projects.length ? projects : ["."]).map(path => resolve(path)), { since: option("since") ? parseTimestamp(option("since")) : null });
    const summary = { ...summarize(records), skipped };
    if (option("json")) writeFileSync(resolve(option("json")), JSON.stringify(summary, null, 2) + "\n");
    if (option("md")) writeFileSync(resolve(option("md")), renderMarkdown(summary));
    if (!option("json") && !option("md")) process.stdout.write(renderMarkdown(summary));
    else console.log(`${records.length} records → ${[option("json"), option("md")].filter(Boolean).join(", ")}`);
  } catch (error) {
    console.error(`debug-summary: ${error.message}`);
    process.exit(2);
  }
}
