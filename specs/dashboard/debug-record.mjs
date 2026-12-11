#!/usr/bin/env node
// Debug mode (data/debug-mode.md): one JSON record per command run in debug/<started>_<agent>_<task>_<id>.json.
// `start` writes the anchors (project, agent, task, time) as a stub when the journal header says `debug: true`
// – otherwise it prints "Debug: off" and writes nothing; `finish` completes the stub from the agent's draft
// (validated against debug-schema.json: enums, tags, 300-character texts, no foreign keys), measures the
// duration, counts the script writes of .cache/writes.json and the bytes of the files read; `abort` closes a
// cancelled run; `rate` stores the instructor's one-click judgement. A stub that is never finished is itself
// a finding (debug-harvest.mjs marks it abandoned).
//
// Run from the course project root:
//   node specs/dashboard/debug-record.mjs start --agent <teaching|artist|learner|development> --task <command>
//        [--params <json>] [--origin chat|terminal] [--parent <id>] [--harness <name>]
//   node specs/dashboard/debug-record.mjs finish <id> --from .cache/debug-<id>.json
//   node specs/dashboard/debug-record.mjs abort <id> --reason "<why>"
//   node specs/dashboard/debug-record.mjs rate <id> --value good|bad|unclear
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { resolve, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { readJournal, loadPacks, debugFlag } from "./journal-model.mjs";
import { currentDate, formatDuration } from "./now.mjs";

const here = dirname(fileURLToPath(import.meta.url));
export const schema = JSON.parse(readFileSync(join(here, "debug-schema.json"), "utf8"));
const enumOf = name => schema.$defs[name].enum;
export const STRUGGLE_TAGS = enumOf("tag");
export const OUTCOMES = enumOf("outcome");
export const RATINGS = enumOf("rating");
export const NEEDED = enumOf("needed");
export const COSTS = enumOf("cost");
export const AGENTS = enumOf("agent");
export const ORIGINS = enumOf("origin");
export const HARNESSES = enumOf("harness");
export const CHECKS = enumOf("check");
export const DRAFT_KEYS = schema.draft.keys;
const TEXT_MAX = schema.$defs.text.maxLength;

export const utc = date => date.toISOString().replace(/\.\d{3}Z$/, "Z");
export const recordFileName = (started, agent, task, id) => `${utc(started).replace(/:/g, "-")}_${agent}_${task}_${id}.json`;

// The harness this process runs in, when it can be told from the environment.
export function detectHarness(env = process.env) {
  if (env.CLAUDECODE) return "claude-code";
  if (Object.keys(env).some(key => /^CODEX_/.test(key))) return "codex";
  return "other";
}

const journalOf = projectDir => {
  const file = resolve(projectDir, "journal.md");
  if (!existsSync(file)) throw new Error("no journal.md – run from the course project root");
  return readFileSync(file, "utf8");
};
const writeRecord = (projectDir, file, record) => writeFileSync(resolve(projectDir, file), JSON.stringify(record, null, 2) + "\n");
const oneOf = (value, list, field) => { if (!list.includes(value)) throw new Error(`${field}: one of ${list.join(", ")} – not ${JSON.stringify(value)}`); };

// The stub at the start of a command; null when the journal header does not say `debug: true`.
export function startRecord(projectDir, { agent, task, params = {}, origin = "terminal", parent = null, harness = detectHarness() }, now = currentDate(projectDir)) {
  const source = journalOf(projectDir);
  if (!debugFlag(source)) return null;
  oneOf(agent, AGENTS, "agent"); oneOf(origin, ORIGINS, "origin"); oneOf(harness, HARNESSES, "harness");
  if (!task || !/^[a-z][a-z0-9-]*$/.test(task)) throw new Error(`task: a command name without the colon, e.g. quick-fix – not ${JSON.stringify(task)}`);
  if (typeof params !== "object" || params === null || Array.isArray(params)) throw new Error("params: a JSON object");
  const journal = readJournal(source, { projectDir, packs: loadPacks() });
  const dir = resolve(projectDir, "debug");
  mkdirSync(dir, { recursive: true });
  let id;
  do { id = randomBytes(3).toString("base64url").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 4).padEnd(4, "0"); } while (readdirSync(dir).some(name => name.endsWith(`_${id}.json`)));
  const record = {
    schema: schema.$id, id, parent,
    project: { path: resolve(projectDir), name: source.match(/^# (.+?)\s*$/m)?.[1] ?? null, language: journal.language, track: journal.track },
    agent, task, params, origin, harness, model: null,
    started: utc(now), finished: null, duration_s: null, abandoned: false,
    outcome: null, outcome_note: null, steps: null, writes: null, reads: [], read_bytes_total: null, instructor: null,
    struggles: [], quality: null, rating: { value: "none", at: null }, lesson: null, spec_suggestion: null, usage: null
  };
  const file = `debug/${recordFileName(now, agent, task, id)}`;
  writeRecord(projectDir, file, record);
  return { id, file, record };
}

export function findRecord(projectDir, id) {
  const dir = resolve(projectDir, "debug");
  const name = existsSync(dir) ? readdirSync(dir).find(item => item.endsWith(`_${id}.json`)) : null;
  if (!name) throw new Error(`no debug record ${id} in debug/`);
  const file = `debug/${name}`;
  return { file, record: JSON.parse(readFileSync(resolve(projectDir, file), "utf8")) };
}

// The agent's finish draft: field errors as "<field>: <problem>"; empty = valid.
export function validateDraft(draft) {
  const errors = [];
  if (typeof draft !== "object" || draft === null || Array.isArray(draft)) return ["draft: must be a JSON object"];
  const isInt = value => Number.isInteger(value) && value >= 0;
  const text = (value, field, required = false) => {
    if (value === undefined || value === null) { if (required) errors.push(`${field}: missing`); return; }
    if (typeof value !== "string") errors.push(`${field}: a string`);
    else if (value.length > TEXT_MAX) errors.push(`${field}: ${value.length} characters, at most ${TEXT_MAX} – keep it short, never quote the instructor or the course`);
  };
  const choice = (value, list, field, required = false) => {
    if (value === undefined || value === null) { if (required) errors.push(`${field}: missing – one of ${list.join(", ")}`); return; }
    if (!list.includes(value)) errors.push(`${field}: one of ${list.join(", ")} – not ${JSON.stringify(value)}`);
  };
  const object = (value, field, keys, run) => {
    if (value === undefined || value === null) return;
    if (typeof value !== "object" || Array.isArray(value)) { errors.push(`${field}: an object`); return; }
    for (const key of Object.keys(value)) if (!keys.includes(key)) errors.push(`${field}.${key}: unknown field (takes ${keys.join(", ")})`);
    run(value);
  };
  const ints = (value, field, keys) => object(value, field, keys, item => { for (const key of keys) if (item[key] !== undefined && item[key] !== null && !isInt(item[key])) errors.push(`${field}.${key}: a whole number ≥ 0`); });
  for (const key of Object.keys(draft)) if (!DRAFT_KEYS.includes(key)) errors.push(`${key}: unknown field (the draft takes ${DRAFT_KEYS.join(", ")})`);
  choice(draft.outcome, OUTCOMES, "outcome", true);
  text(draft.outcome_note, "outcome_note");
  object(draft.steps, "steps", ["planned", "done", "loops", "cap_hit"], steps => {
    for (const key of ["planned", "done", "loops"]) if (steps[key] !== undefined && steps[key] !== null && !isInt(steps[key])) errors.push(`steps.${key}: a whole number ≥ 0`);
    if (steps.cap_hit !== undefined && typeof steps.cap_hit !== "boolean") errors.push("steps.cap_hit: true or false");
  });
  ints(draft.writes, "writes", ["by_hand"]);
  if (draft.reads !== undefined) {
    if (!Array.isArray(draft.reads)) errors.push("reads: a list of {file, needed}");
    else draft.reads.forEach((item, i) => object(item, `reads[${i}]`, ["file", "needed"], read => { text(read.file, `reads[${i}].file`, true); choice(read.needed, NEEDED, `reads[${i}].needed`, true); }));
  }
  ints(draft.instructor, "instructor", ["questions", "info_missing", "forms"]);
  if (draft.struggles !== undefined) {
    if (!Array.isArray(draft.struggles)) errors.push("struggles: a list of {tag, where, note, cost}");
    else draft.struggles.forEach((item, i) => object(item, `struggles[${i}]`, ["tag", "where", "note", "cost"], struggle => {
      if (struggle.tag === undefined || struggle.tag === null) errors.push(`struggles[${i}].tag: missing – one of ${STRUGGLE_TAGS.join(", ")}`);
      else if (!STRUGGLE_TAGS.includes(struggle.tag)) errors.push(`struggles[${i}].tag: unknown tag ${JSON.stringify(struggle.tag)}`);
      text(struggle.where, `struggles[${i}].where`, true); text(struggle.note, `struggles[${i}].note`, true); choice(struggle.cost, COSTS, `struggles[${i}].cost`, true);
    }));
  }
  object(draft.quality, "quality", ["self", "reason", "checks"], quality => {
    if (quality.self !== undefined && quality.self !== null && !(Number.isInteger(quality.self) && quality.self >= 1 && quality.self <= 5)) errors.push("quality.self: a whole number from 1 to 5");
    text(quality.reason, "quality.reason");
    object(quality.checks, "quality.checks", ["validate_journal", "check_material"], checks => { choice(checks.validate_journal, CHECKS, "quality.checks.validate_journal"); choice(checks.check_material, CHECKS, "quality.checks.check_material"); });
  });
  text(draft.lesson, "lesson");
  object(draft.spec_suggestion, "spec_suggestion", ["file", "change"], suggestion => { text(suggestion.file, "spec_suggestion.file", true); text(suggestion.change, "spec_suggestion.change", true); });
  if (draft.model !== undefined && draft.model !== null && typeof draft.model !== "string") errors.push("model: a string");
  return errors;
}

const scriptWrites = (projectDir, from, to) => {
  try {
    return JSON.parse(readFileSync(resolve(projectDir, ".cache", "writes.json"), "utf8")).filter(item => { const at = new Date(item.at).getTime(); return at >= from.getTime() && at <= to.getTime(); }).length;
  } catch { return 0; }
};
const finished = (record, now) => ({ finished: utc(now), duration_s: Math.round((now.getTime() - new Date(record.started).getTime()) / 1000) });
const open = (record, id) => { if (record.finished !== null) throw new Error(`debug record ${id} already finished at ${record.finished}`); };

export function finishRecord(projectDir, id, draft, now = currentDate(projectDir)) {
  const { file, record } = findRecord(projectDir, id);
  open(record, id);
  const errors = validateDraft(draft);
  if (errors.length) throw new Error(errors.join("\n"));
  const reads = (draft.reads ?? []).map(item => { let bytes = null; try { bytes = statSync(resolve(projectDir, item.file)).size; } catch { bytes = null; } return { file: item.file, needed: item.needed, bytes }; });
  const quality = { self: null, reason: null, ...(draft.quality ?? {}), checks: { validate_journal: "not-run", check_material: "not-run", ...(draft.quality?.checks ?? {}) } };
  Object.assign(record, finished(record, now), {
    outcome: draft.outcome, outcome_note: draft.outcome_note ?? null,
    steps: { planned: null, done: null, loops: 0, cap_hit: false, ...(draft.steps ?? {}) },
    writes: { scripts: scriptWrites(projectDir, new Date(record.started), now), by_hand: draft.writes?.by_hand ?? 0 },
    reads, read_bytes_total: reads.reduce((sum, item) => sum + (item.bytes ?? 0), 0),
    instructor: { questions: 0, info_missing: 0, forms: 0, ...(draft.instructor ?? {}) },
    struggles: draft.struggles ?? [], quality, lesson: draft.lesson ?? null, spec_suggestion: draft.spec_suggestion ?? null,
    model: draft.model ?? record.model
  });
  const warnings = [];
  const unneeded = reads.filter(item => item.needed === "no").length;
  if (unneeded >= 3) warnings.push(`${unneeded} files read but not needed – candidate for spec-overread (name the rule that sent you there)`);
  if (quality.self >= 4 && record.outcome !== "done") warnings.push(`self ${quality.self} with outcome ${record.outcome} – check the grade`);
  writeRecord(projectDir, file, record);
  return { file, record, warnings };
}

export function abortRecord(projectDir, id, reason, now = currentDate(projectDir)) {
  const { file, record } = findRecord(projectDir, id);
  open(record, id);
  if (typeof reason !== "string" || !reason.trim() || reason.length > TEXT_MAX) throw new Error(`reason: a short text, at most ${TEXT_MAX} characters`);
  Object.assign(record, finished(record, now), { outcome: "aborted", outcome_note: reason });
  writeRecord(projectDir, file, record);
  return { file, record };
}

export function rateRecord(projectDir, id, value, now = currentDate(projectDir)) {
  const { file, record } = findRecord(projectDir, id);
  oneOf(value, RATINGS.filter(item => item !== "none"), "rating");
  record.rating = { value, at: utc(now) };
  writeRecord(projectDir, file, record);
  return { file, record };
}

// "done · 4 min · 2 struggles (spec-unclear, rework) · self 4/5"
export function summaryLine(record) {
  const struggles = record.struggles ?? [];
  const tags = struggles.length ? ` (${struggles.map(item => item.tag).join(", ")})` : "";
  const count = struggles.length === 0 ? "no struggles" : struggles.length === 1 ? `1 struggle${tags}` : `${struggles.length} struggles${tags}`;
  const self = record.quality?.self ? `self ${record.quality.self}/5` : "self –";
  return `${record.outcome ?? "open"} · ${record.duration_s === null ? "running" : formatDuration(record.duration_s * 1000)} · ${count} · ${self}`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const usage = "usage: node specs/dashboard/debug-record.mjs start --agent <agent> --task <command> [--params <json>] [--origin chat|terminal] [--parent <id>] [--harness <name>]\n       node specs/dashboard/debug-record.mjs finish <id> --from .cache/debug-<id>.json\n       node specs/dashboard/debug-record.mjs abort <id> --reason \"<why>\"\n       node specs/dashboard/debug-record.mjs rate <id> --value good|bad|unclear";
  const args = process.argv.slice(2);
  const option = name => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
  const [command, id] = args;
  const fail = message => { console.error(message); process.exit(2); };
  const projectDir = resolve(".");
  try {
    if (command === "start") {
      if (!option("agent") || !option("task")) fail(usage);
      let params = {};
      if (option("params") !== undefined) { try { params = JSON.parse(option("params")); } catch { fail("--params: a JSON object, e.g. '{\"number\":1}'"); } }
      const started = startRecord(projectDir, { agent: option("agent"), task: option("task"), params, origin: option("origin") ?? "terminal", parent: option("parent") ?? null, harness: option("harness") ?? detectHarness() });
      console.log(started ? `Debug record ${started.id} started (${started.file})` : "Debug: off");
    } else if (command === "finish") {
      if (!id || !option("from")) fail(usage);
      let draft;
      try { draft = JSON.parse(readFileSync(resolve(projectDir, option("from")), "utf8")); } catch (error) { fail(`--from: cannot read the draft (${error.message})`); }
      const done = finishRecord(projectDir, id, draft);
      console.log(summaryLine(done.record));
      done.warnings.forEach(warning => console.log(`Warning: ${warning}`));
      console.log(`Written: ${done.file}`);
    } else if (command === "abort") {
      if (!id || !option("reason")) fail(usage);
      const done = abortRecord(projectDir, id, option("reason"));
      console.log(`${summaryLine(done.record)}\nWritten: ${done.file}`);
    } else if (command === "rate") {
      if (!id || !option("value")) fail(usage);
      const done = rateRecord(projectDir, id, option("value"));
      console.log(`Rating ${done.record.rating.value} stored in ${done.file}`);
    } else fail(usage);
  } catch (error) {
    fail(`debug-record: ${error.message}`);
  }
}
