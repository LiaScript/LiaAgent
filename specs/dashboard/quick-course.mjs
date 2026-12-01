// The quick course (tasks/quick-course.md): writes the journal state of a mini course in ONE write, all or nothing –
// the state tasks/init-course.md (Mini Track, M4) and tasks/create-mini-course.md (step 5) leave after four
// dialogs: the short frame with `Track: mini`, the short outline, the when-needed markers, unit 1 with
// Material ✅ and the overview. So every later command (:validate-course 1, :quick-fix 1 …, :try-as-learner 1,
// the growth offer) works unchanged. Run from the course project root, after README.md was written:
//
//   node specs/dashboard/quick-course.mjs <draft.json>   the empty journal becomes the quick course
//   node specs/dashboard/quick-course.mjs --approved     records the instructor's approval of unit 1
//
// draft.json – what the instructor confirmed with "Write it like this":
// {
//   "language": "de",                     course language (a pack in templates/i18n/, else the journal stays English)
//   "title": "…", "learners": "…",        the page title; who learns (age or level, how many)
//   "minutes": 20,                        the length of the one lesson (Course Profile → Units)
//   "objectives": ["…"],                  1–3 observable learning objectives
//   "slides": ["…"],                      the slide list, one line per slide
//   "person": "du", "author": "…",        how learners are addressed; the name in the material header
//   "summary": "…",                       optional: what learners can do at the end (default: the objectives)
//   "contact": "…", "tone": "informal", "instructorAddress": "Sie", "source": "…", "context": "…",
//   "unit": {"one": "Lernseite", "many": "Lernseiten"}     optional: the word for the one lesson
// }
// Exit code 0: written (or nothing left to do) · 2: refused, nothing written (the reason on stderr).
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, realpathSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { readJournal, loadPacks, englishTerms, englishUnitSteps } from "./journal-model.mjs";
import { laterOf, laterMarker, sectionSlug, stepsOf, englishLightStepTitles } from "./tracks.mjs";
import { derive, patchJournal, missingText } from "./derive-dashboard.mjs";
import { englishActions } from "./actions.mjs";
import { applyMap } from "./localize-journal.mjs";
import { currentDate } from "./now.mjs";
import { countWrite } from "./write-count.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const BLOCK = /```json @Dashboard\.View\n([\s\S]*?)\n```/;
// The mark of a quick course in unit 1 (an English key in a comment): the quick rule of publish-page.mjs reads it.
export const quickMark = "written by :quick-course";

// The fixed words of a quick course; a language pack translates them under `quick`.
export const englishQuick = {
  frameLead: "**Course frame:** confirmed on {date}.",
  tableHead: "| Item | Decided |",
  plan: "Plan", planValue: "one page, written in one pass (quick course)",
  topic: "Topic and title", learners: "Learners", time: "Time", timeValue: "about {n} minutes",
  person: "Learners are addressed as", access: "Access", accessValue: "by link", language: "Language of the page", source: "Source",
  technical: "Technical settings for the assistant",
  note: "Quick course: written in one pass on {date}; the thorough check is still open.",
  outlineTitle: "Title", outlineAudience: "Target Audience", outlineObjectives: "Learning Objectives",
  summary: "Summary", decisions: "Decisions",
  written: "written in one pass (quick course) – the thorough check is still open",
  approved: "material approved",
  context: "{learners} · {n} minutes",
  subtitle: "“{title}” is written. Have a look at the page; the thorough check is still open.",
  subtitlePublished: "“{title}” is published. The thorough check is still open.",
  processTitle: "How your page comes together",
  processDescription: "The steps from the frame to the link for the learners. This overview always shows where we are.",
  processNote: "You can step back at any time. The page only counts as finished once its check has passed and you have approved it.",
  why: {
    frame: "Topic, learners, time and the learning objectives decide what goes on the page.",
    material: "Texts and quiz questions grow out of the plan.",
    check: "The check shows whether the page fits the objectives, the time and the learners.",
    publish: "The page gets a link for the learners."
  },
  unit: { one: "lesson", many: "lessons" }
};

const packFor = (language, packs) => packs.find(item => String(item.language ?? "").slice(0, 2).toLowerCase() === String(language).slice(0, 2).toLowerCase()) ?? null;
export const quickWords = pack => ({ ...englishQuick, ...(pack?.quick ?? {}), why: { ...englishQuick.why, ...(pack?.quick?.why ?? {}) } });
const fill = (text, values) => String(text).replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
const oneLine = value => String(value ?? "").replace(/\s+/g, " ").trim();
const isoDate = date => new Intl.DateTimeFormat("sv-SE").format(date);
const blockOf = data => "```json @Dashboard.View\n" + JSON.stringify(data, null, 2) + "\n```";

// The draft with every text on one line; throws with all its problems.
export function readDraft(input) {
  const draft = { ...(input && typeof input === "object" ? input : {}) };
  const problems = [];
  for (const key of ["title", "learners", "person", "author", "summary", "contact", "tone", "instructorAddress", "source", "context"]) draft[key] = oneLine(draft[key]);
  for (const key of ["title", "learners", "person", "author"]) if (!draft[key]) problems.push(`"${key}" is missing`);
  draft.language = oneLine(draft.language).toLowerCase();
  if (!/^[a-z]{2,3}(-[a-z0-9]+)*$/.test(draft.language)) problems.push('"language" needs a language code such as "en" or "de"');
  draft.minutes = Number(draft.minutes);
  if (!(draft.minutes > 0)) problems.push('"minutes" needs the length of the lesson in minutes');
  for (const key of ["objectives", "slides"]) draft[key] = Array.isArray(draft[key]) ? draft[key].map(oneLine).filter(Boolean) : [];
  if (draft.objectives.length < 1 || draft.objectives.length > 3) problems.push(`a quick course has 1–3 objectives ("objectives" has ${draft.objectives.length})`);
  if (!draft.slides.length) problems.push('"slides" needs the slide list');
  if (draft.unit !== undefined) {
    draft.unit = { one: oneLine(draft.unit?.one), many: oneLine(draft.unit?.many) };
    if (!/^[\p{L}\w-]+$/u.test(draft.unit.one) || !draft.unit.many) problems.push('"unit" needs the word for the lesson as {"one": "…", "many": "…"}, one word each');
  }
  if (problems.length) throw new Error(problems.join("; "));
  draft.tone ||= "informal";
  draft.summary ||= draft.objectives.join(" ");
  return draft;
}

// Is the journal still the empty template – in English or with a language pack applied (tasks/start.md step 4)?
// The Dashboard block does not count: its footer carries the day of the language switch.
export function isEmptyJournal(source, template, packs) {
  const bare = text => String(text).replace(BLOCK, "");
  return bare(source) === bare(template) || packs.some(pack => { const applied = applyMap(template, pack).text; return applied != null && bare(applied) === bare(source); });
}

const sectionPattern = key => new RegExp(`(^## ${key}\\b[^\\n]*\\n)([\\s\\S]*?)(?=\\n---\\n\\n## )`, "m");
// Replaces the one-line note of an unfilled section ("_Still empty – …_") by the section's content.
function fillSection(text, key, body) {
  const pattern = sectionPattern(key);
  if (!pattern.test(text)) throw new Error(`no section ## ${key} in the empty journal`);
  return text.replace(pattern, (all, head, old) => {
    if (!/^_[^\n]*_$/m.test(old)) throw new Error(`## ${key} has no one-line note to replace`);
    return head + old.replace(/^_[^\n]*_$/m, () => body);
  });
}

function contextBody(draft, words, unit, dateText) {
  const cell = value => String(value).replace(/\|/g, "\\|");
  let languageName = draft.language;
  try { languageName = new Intl.DisplayNames([draft.language], { type: "language" }).of(draft.language) ?? draft.language; } catch { /* the code stands for itself */ }
  const rows = [
    [words.plan, words.planValue], [words.topic, draft.title], [words.learners, draft.learners],
    [words.time, fill(words.timeValue, { n: draft.minutes })], [words.person, draft.person], [words.access, words.accessValue],
    [words.language, languageName], ...(draft.source ? [[words.source, draft.source]] : [])
  ];
  return [
    fill(words.frameLead, { date: dateText }), "",
    '<!-- data-type="none" -->', words.tableHead, "|---|---|", ...rows.map(([item, decided]) => `| ${cell(item)} | ${cell(decided)} |`), "",
    `<details><summary>${words.technical}</summary>`, "",
    "* __Course Type:__", "  1. Type: single-lesson", `  2. Working Title: ${draft.title}`, `  3. Target Group: ${draft.learners}`, "",
    "* __Track:__", "  1. Track: mini", "  2. Convert mode: n/a", `  3. Source: ${draft.source || "n/a"}`, "",
    "* __Terminology:__", `  1. sessions-called: ${unit.one}`, "",
    "* __Course Profile:__", "  1. Persona type: tutor", "  2. Agenda required: no", "  3. Pacing: n/a", "  4. Assessment defaults: self-check quizzes", `  5. Units: 1 × ${draft.minutes} min`, "  6. Delivery: link", "",
    "* __File Structure:__", "  1. Mode: single-file", "  2. Session folder naming: n/a", "",
    "* __Conventions & Standards:__", `  1. Language: ${draft.language}`, `  2. Tone: ${draft.tone}`, `  3. Person: ${draft.person}`, `  4. Instructor Address: ${draft.instructorAddress}`, `  5. Author: ${draft.author}`, `  6. Contact: ${draft.contact}`.trimEnd(), "",
    "* __Additional Notes:__", `  - ${fill(words.note, { date: dateText })}`, "",
    "</details>"
  ].join("\n");
}

const numbered = list => list.map((item, index) => `  ${index + 1}. ${item}`);
const outlineBody = (draft, words, terms) => [
  '<!-- data-key="title" -->', `* __${words.outlineTitle}:__`, `  ${draft.title}`, "",
  '<!-- data-key="target-audience" -->', `* __${words.outlineAudience}:__`, `  ${draft.learners}`, "",
  '<!-- data-key="learning-goals" -->', `* __${words.outlineObjectives}:__`, ...numbered(draft.objectives), "",
  '<!-- data-key="session-overview" -->', `* __${terms.outlineSlides}:__`, ...numbered(draft.slides)
].join("\n");

const unitBlock = (draft, words, dateText, day) => [
  `### 1. ${draft.title}`, "",
  `<!--- Unit 1 of the mini course, ${quickMark} on ${day}; the whole root README.md is this unit. --->`, "",
  '<!-- data-key="summary" -->', `**${words.summary}:**`, "", draft.summary, "",
  '<!-- data-key="decisions" -->', `**${words.decisions}:**`, "", `- **${dateText}:** ${words.written}`, ""
].join("\n");

// The empty journal with the quick course in it; the overview's own texts are set, its derived fields follow in
// deriveText. `source` only decides whether the journal is still empty: the result is built from the template.
export function quickJournal(source, input, { template, packs = loadPacks(), now = currentDate() } = {}) {
  const draft = readDraft(input);
  if (!isEmptyJournal(source, template, packs)) throw new Error("journal.md is not the empty journal – a course is already planned here (continue with its next step, or :create-mini-course)");
  const pack = packFor(draft.language, packs);
  const words = quickWords(pack);
  const terms = { ...englishTerms, ...(pack?.terms ?? {}) };
  const unit = draft.unit ?? words.unit;
  draft.instructorAddress ||= pack ? pack.quick?.instructorAddress ?? "you" : "you";
  const dateText = now.toLocaleDateString(draft.language);

  let text = pack ? applyMap(template, pack, { now }).text : template;
  if (text == null) throw new Error(`the language pack "${pack.language}" no longer fits the empty journal`);
  // Without a pack the journal's own texts stay English, so its header says so: the overview takes its words from
  // that language. The course language stands in the frame and in README.md; the language switch translates later.
  text = text.replace(/^language:\s*\S+/m, () => `language: ${pack ? draft.language : "en"}`);
  text = text.replace(/^# [^\n]*$/m, () => `# ${draft.title}`);
  // The unit word in the fixed lines of the pack (tasks/init-course.md step 11).
  if (pack?.unitWord && Array.isArray(pack.unitLines)) {
    const lines = text.split("\n");
    for (const original of pack.unitLines) {
      const index = lines.indexOf(original);
      if (index >= 0) lines[index] = original.split(pack.unitWord.many).join(unit.many).split(pack.unitWord.one).join(unit.one);
    }
    text = lines.join("\n");
  }
  text = fillSection(text, "Course Context", contextBody(draft, words, unit, dateText));
  text = fillSection(text, "Outline", outlineBody(draft, words, terms));
  // The sections a mini course does not need yet (tracks.mjs → laterOf).
  const addLabel = pack?.actions?.["activate-section"]?.label ?? englishActions["activate-section"].label;
  const later = key => `${laterMarker}\n\n_${terms.laterNote}_\n\n[➕ ${addLabel}](agent:teaching/activate-section?section=${sectionSlug(key)}) \`:activate-section ${sectionSlug(key)}\`\n`;
  for (const key of laterOf("mini")) {
    const pattern = key === "Learner Personas" ? /(^### Learner Personas[^\n]*\n)([\s\S]*?)(?=\n---)/m : sectionPattern(key);
    if (!pattern.test(text)) throw new Error(`no section ${key} in the empty journal`);
    text = text.replace(pattern, (all, head) => `${head}\n${later(key)}`);
  }
  // Unit 1: the note of the empty template goes, the technical table gets its row, the unit its entry.
  const sessions = sectionPattern("Sessions");
  const table = /(\| # \| Title \| Type \| Skeleton \| Material \| Done \| Notes \|\n\|[-|]+\|\n)/;
  const entry = /(<\/details>\n)$/;
  text = text.replace(sessions, (all, head, body) => {
    if (!/^_[^\n]*_\n/m.test(body) || !table.test(body) || !entry.test(body)) throw new Error("## Sessions is not the empty section");
    return head + body.replace(/^_[^\n]*_\n\n?/m, "")
      .replace(table, (row, tableHead) => `${tableHead}| 1 | ${draft.title.replace(/\|/g, "\\|")} | n/a | ✅ | ✅ | ❌ | |\n`)
      .replace(entry, (end, details) => `${details}\n${unitBlock(draft, words, dateText, isoDate(now))}`);
  });

  const data = JSON.parse(text.match(BLOCK)[1]);
  data.title = draft.title;
  data.context = draft.context || fill(words.context, { learners: draft.learners, n: draft.minutes });
  data.subtitle = fill(words.subtitle, { title: draft.title });
  data.unitLabel = { one: unit.one, many: unit.many };
  data.unitsTitle = unit.many.charAt(0).toUpperCase() + unit.many.slice(1);
  // The unit's own steps without the planning sketch a mini course has none of: the material is written,
  // images are not planned, the check comes next (derive sets the image and check states from the journal).
  const unitSteps = (pack?.unitSteps ?? englishUnitSteps).slice(1).map((step, index) => ({ title: step.title, state: ["done", "optional"][index] ?? "planned", ...(step.why ? { why: step.why } : {}) }));
  data.units = [{ id: 1, title: draft.title, summary: draft.summary, state: "planned", process: { title: draft.title, steps: unitSteps } }];
  const titles = pack?.lightStepTitles ?? englishLightStepTitles;
  data.process = {
    title: words.processTitle, description: words.processDescription,
    steps: stepsOf("mini").map(key => ({ title: titles[key], state: "planned", why: words.why[key] })),
    note: words.processNote
  };
  data.explore = (data.explore ?? []).filter(card => card.href === "agent:teaching/help");
  delete data.links;
  return text.replace(BLOCK, () => blockOf(data));
}

// The derived fields of the overview and the lines of ## Sessions that follow them, until nothing changes.
// `change` edits the overview's own texts first (e.g. the subtitle).
export function deriveText(text, projectDir, change) {
  let current = text;
  for (let pass = 0; pass < 4; pass++) {
    const journal = readJournal(current, { projectDir, packs: loadPacks() });
    const input = JSON.parse(current.match(BLOCK)?.[1] ?? "null");
    if (!input) throw new Error("no Dashboard block");
    if (pass === 0 && change) change(input, journal);
    const derived = derive(journal, input);
    const patched = patchJournal(current.replace(BLOCK, () => blockOf(derived.data)), journal, derived);
    const missing = [...derived.missing, ...(patched.missing ?? [])];
    if (missing.length) throw new Error(`words the overview needs are missing:\n${missing.map(missingText).join("\n")}`);
    if (patched.source === current) break;
    current = patched.source;
  }
  return current;
}

// Checks the journal text before it is written (as write-dashboard.mjs does): errors the write would add stop it.
export function writeChecked(file, text, script) {
  const dir = dirname(file);
  const validator = resolve(here, "validate-journal.mjs");
  const candidate = resolve(dir, ".cache", "journal-candidate.tmp");
  mkdirSync(dirname(candidate), { recursive: true });
  writeFileSync(candidate, text);
  const check = spawnSync(process.execPath, [validator, file, "--source", candidate], { encoding: "utf8" });
  rmSync(candidate, { force: true });
  const errorsOf = run => run.status === 2 ? (run.stderr.split("ERRORS:")[1] ?? "").split("\n").filter(line => line.startsWith("- ")) : [];
  const before = existsSync(file) ? errorsOf(spawnSync(process.execPath, [validator, file], { encoding: "utf8" })) : [];
  const added = errorsOf(check).filter(line => !before.includes(line));
  if (added.length) throw new Error(`the journal would get errors:\n${added.join("\n")}`);
  writeFileSync(file, text);
  countWrite(dir, script, "journal.md");
  // What the validator says about the journal as written (the check above compared parts with the file on disk).
  const after = spawnSync(process.execPath, [validator, file], { encoding: "utf8" });
  return (after.stdout + after.stderr).trim().split("\n").filter(line => /^(- |Warnings|Hints|ERRORS)/.test(line)).join("\n");
}

// The lines [start, end) of unit n's entry up to its first #### block (the skeleton part with the decisions).
export function unitPart(lines, n) {
  const start = lines.findIndex(line => new RegExp(`^### ${n}\\.\\s`).test(line));
  if (start < 0) return null;
  let end = lines.findIndex((line, index) => index > start && (/^#{2,4} /.test(line) || line === "---"));
  if (end < 0) end = lines.length;
  return [start, end];
}

// The approval of unit n as a dated decision ("- **{date}:** material approved", tasks/coauthor-materials.md
// step 7); the overview derives it. Returns the text unchanged when the unit is approved already.
export function approveUnit(text, n, { projectDir, now = currentDate(), packs = loadPacks() } = {}) {
  const journal = readJournal(text, { projectDir, packs });
  const unit = journal.units.find(item => item.n === String(n));
  const lines = text.split("\n");
  const part = unitPart(lines, n);
  if (!unit?.material || !part) throw new Error(`unit ${n} has no material yet – there is nothing to approve`);
  if (unit.approved) return text;
  const words = quickWords(packFor(journal.language, packs));
  const entry = `- **${now.toLocaleDateString(journal.language)}:** ${words.approved}`;
  const [start, end] = part;
  const marker = lines.findIndex((line, index) => index > start && index < end && /<!--\s*data-key="decisions"\s*-->/.test(line));
  let last = end - 1;
  while (last > start && !lines[last].trim()) last--;
  if (marker < 0) lines.splice(last + 1, 0, "", '<!-- data-key="decisions" -->', `**${words.decisions}:**`, "", entry);
  else {
    let bullet = -1;
    for (let index = marker + 1; index < end; index++) if (/^- /.test(lines[index])) bullet = index;
    lines.splice((bullet >= 0 ? bullet : last) + 1, 0, ...(bullet >= 0 ? [entry] : ["", entry]));
  }
  return lines.join("\n");
}

// Run as a command (also through a linked specs folder), not when imported.
const isCommand = (() => { try { return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isCommand) {
  const args = process.argv.slice(2);
  const file = resolve("journal.md");
  const dir = dirname(file);
  try {
    if (!existsSync(file)) throw new Error("no journal.md – run from the course project root (the empty journal comes with :start)");
    const source = readFileSync(file, "utf8");
    if (args[0] === "--approved" && args.length === 1) {
      const approved = approveUnit(source, 1, { projectDir: dir });
      if (approved === source) console.log("Unit 1 is approved already – nothing written.");
      else {
        const notes = writeChecked(file, deriveText(approved, dir), "quick-course.mjs");
        console.log("Approval of unit 1 recorded – one write.");
        if (notes) console.log(notes);
      }
    } else if (args.length === 1 && !args[0].startsWith("--")) {
      if (!existsSync(resolve(args[0]))) throw new Error(`draft ${args[0]} not found`);
      const readme = resolve(dir, "README.md");
      if (!existsSync(readme) || !readFileSync(readme, "utf8").trim()) throw new Error("README.md is missing or empty – write the material first, the journal records it as written");
      const template = readFileSync(resolve(here, "..", "templates", "journal.md"), "utf8");
      const text = deriveText(quickJournal(source, JSON.parse(readFileSync(resolve(args[0]), "utf8")), { template }), dir);
      const notes = writeChecked(file, text, "quick-course.mjs");
      const next = JSON.parse(text.match(BLOCK)[1]).next;
      console.log(`Quick course written to journal.md – one write: frame, short outline, when-needed markers, unit 1 and the overview.`);
      console.log(`Next step of the overview: ${next?.label ?? "–"} (${next?.command ?? "no command"}).`);
      if (notes) console.log(notes);
    } else {
      console.error("usage: node specs/dashboard/quick-course.mjs <draft.json>   (the empty journal becomes the quick course)\n       node specs/dashboard/quick-course.mjs --approved     (records the approval of unit 1)");
      process.exit(2);
    }
  } catch (error) {
    console.error(`quick-course: ${error.message} – nothing was written`);
    process.exit(2);
  }
}
