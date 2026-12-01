// Publishing a single-file course through the MCP git tools (tasks/publish-page.md): the parts a script can
// guarantee – the gate, the allow-list that keeps planning and chat out of the repository, and the record of
// the publication in the journal. The upload itself is the agent's (`git_login`, `git_publish` / `git_sync`).
// Run from the course project root:
//
//   node specs/dashboard/publish-page.mjs --gate        may this course be published? prints the rule or the reasons
//   node specs/dashboard/publish-page.mjs --gitignore   writes the allow-list .gitignore (or confirms it is in place)
//   node specs/dashboard/publish-page.mjs --published <link> --repo <owner/name> --commit <hash> [--branch main] [--approved] [--contact <address>]
//                                                       records the publication (the approval, the contact address) in one write
//
// The gate is open by one of two rules:
// - the course check passed: `Mode: course` and `Result: PASS` under ## Validation (tasks/validate-course.md);
// - the quick rule: a quick course (unit 1 carries the mark of quick-course.mjs) on the mini track with exactly one
//   unit in single-file mode, no check report for the unit yet, and a README.md whose source shows no error.
//   Once a check report exists, the course check decides again.
// Exit code 0: gate open / done · 1: gate closed · 2: refused, nothing written (the reason on stderr).
import { readFileSync, writeFileSync, existsSync, realpathSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { readJournal, loadPacks } from "./journal-model.mjs";
import { analyseMaterial } from "./check-material.mjs";
import { currentDate } from "./now.mjs";
import { quickMark, quickWords, approveUnit, deriveText, writeChecked, unitPart } from "./quick-course.mjs";

// What a commit of everything may hold: the page, its media and this list. Everything else in the project –
// journal.md, specs/, the assistant's files, .chats/ – stays local. `!/assets` without a trailing slash: with one,
// the git library of the MCP server skips the whole folder.
export const allowList = ["/*", "!/README.md", "!/assets", "!/.gitignore"];

const rulesOf = text => String(text).split("\n").map(line => line.trim()).filter(line => line && !line.startsWith("#"));
const isoDate = date => new Intl.DateTimeFormat("sv-SE").format(date);

// { open, rule: "course" | "quick" | null, reasons }.
export function gate(source, projectDir, packs = loadPacks()) {
  const journal = readJournal(source, { projectDir, packs });
  // One page in one file is all this task uploads; a course in several files is :create-project's.
  const singleFile = /^\s*\d+\.\s*Mode:\s*single-file\b/m.test(source);
  if (!singleFile) return { open: false, rule: null, reasons: ["the course is not in single-file mode – publish it with :create-project"], journal };
  if (journal.validation.mode === "course" && journal.validation.result === "PASS") return { open: true, rule: "course", reasons: [], journal };
  const lines = source.split("\n");
  const part = unitPart(lines, 1);
  const entry = part ? lines.slice(part[0], part[1]).join("\n") : "";
  if (!entry.includes(quickMark)) return { open: false, rule: null, reasons: ["publishing needs a passed course check: `Mode: course` and `Result: PASS` under ## Validation (:validate-course)"], journal };
  const reasons = [];
  const unit = journal.units.find(item => item.n === "1");
  if (journal.track !== "mini") reasons.push("the course is no longer a mini course");
  if (journal.units.length !== 1) reasons.push(`the course has ${journal.units.length} units, the quick rule needs exactly one`);
  // The whole entry of the unit, its #### blocks included.
  const next = lines.findIndex((line, index) => index > (part?.[0] ?? 0) && (/^#{2,3} /.test(line) || line === "---"));
  const whole = part ? lines.slice(part[0], next < 0 ? lines.length : next).join("\n") : "";
  if (unit?.report?.result || /data-key="validation-report"/.test(whole)) reasons.push("unit 1 has a check report: from then on the course check decides (`Mode: course`, `Result: PASS`)");
  const readme = resolve(projectDir, "README.md");
  if (!unit?.material || !existsSync(readme)) reasons.push("README.md, the material of unit 1, is missing");
  else {
    const problems = analyseMaterial(readFileSync(readme, "utf8")).problems;
    if (problems.length) reasons.push(`README.md has ${problems.length} error${problems.length === 1 ? "" : "s"} in its source: ${problems.join("; ")}`);
  }
  return { open: !reasons.length, rule: reasons.length ? null : "quick", reasons, journal };
}

// Sets the fields of ## Publishing; the keys stay English (the dashboard reads `__State:__ published …`).
export function recordPublication(source, { link, repo, commit, branch = "main", day }) {
  const section = /(^## Publishing\b[^\n]*\n)([\s\S]*?)(?=\n---\n\n## |(?![\s\S]))/m;
  if (!section.test(source)) throw new Error("no section ## Publishing");
  return source.replace(section, (all, head, body) => {
    let text = body;
    for (const [key, value] of [["Repository", `https://github.com/${repo}`], ["Branch", branch], ["Viewer URL", link], ["State", `published on ${day} (commit ${commit})`]]) {
      const field = new RegExp(`^(\\s*[*-]\\s+__${key}:__)[^\\n]*$`, "m");
      if (!field.test(text)) throw new Error(`## Publishing has no field __${key}:__`);
      text = text.replace(field, (line, label) => `${label} ${value}`);
    }
    return head + text;
  });
}

// The contact address of the page in ## Course Context → Conventions (publishing needs it as `email:` in the header).
export function recordContact(source, contact) {
  const section = /(^## Course Context\b[^\n]*\n)([\s\S]*?)(?=\n---\n\n## )/m;
  return source.replace(section, (all, head, body) => {
    if (/^\s*\d+\.\s*Contact:/m.test(body)) return head + body.replace(/^(\s*\d+\.\s*Contact:)[^\n]*$/m, (line, label) => `${label} ${contact}`);
    const author = body.match(/^(\s*)(\d+)\.\s*Author:[^\n]*$/m);
    if (!author) throw new Error("## Course Context has no Author line to put the contact address after");
    return head + body.replace(author[0], () => `${author[0]}\n${author[1]}${Number(author[2]) + 1}. Contact: ${contact}`);
  });
}

// Run as a command (also through a linked specs folder), not when imported.
const isCommand = (() => { try { return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isCommand) {
  const args = process.argv.slice(2);
  const option = name => { const index = args.indexOf(`--${name}`); const value = index >= 0 ? args[index + 1] : undefined; return value && !value.startsWith("--") ? value : undefined; };
  const file = resolve("journal.md");
  const dir = dirname(file);
  const usage = "usage: node specs/dashboard/publish-page.mjs --gate | --gitignore | --published <link> --repo <owner/name> --commit <hash> [--branch <name>] [--approved] [--contact <address>]";
  try {
    if (!existsSync(file)) throw new Error("no journal.md – run from the course project root");
    const source = readFileSync(file, "utf8");
    if (args[0] === "--gate" && args.length === 1) {
      const result = gate(source, dir);
      if (result.open && result.rule === "course") console.log("Gate open: course check passed.");
      else if (result.open) {
        console.log("Gate open: quick rule – a quick course with one unit in one file, no check report yet, the source of README.md without errors.");
        console.log("Not checked: the content against the objectives, the length, the wording for the learners, the rendered page beyond `check-material.mjs`. Say so before publishing; publishing also needs the instructor's approval (--approved).");
      } else {
        console.log("Gate closed:");
        result.reasons.forEach(reason => console.log(`- ${reason}`));
      }
      process.exit(result.open ? 0 : 1);
    } else if (args[0] === "--gitignore" && args.length === 1) {
      const target = resolve(dir, ".gitignore");
      const own = existsSync(target) && JSON.stringify(rulesOf(readFileSync(target, "utf8"))) === JSON.stringify(allowList);
      if (existsSync(target) && !own) throw new Error("a .gitignore with other rules exists – `git_publish` uploads everything that file lets through; decide with the instructor in the terminal which files go public (:create-project)");
      // A repository that was there before may track files the list cannot take back.
      if (existsSync(resolve(dir, ".git")) && !readJournal(source, { projectDir: dir, packs: loadPacks() }).published) throw new Error("this folder is already a git repository – the allow-list cannot take back files it tracks; publish through :create-project (terminal)");
      if (own) console.log("The allow-list .gitignore is in place: only README.md, assets/ and .gitignore go into the repository.");
      else {
        writeFileSync(target, allowList.join("\n") + "\n");
        console.log("Wrote .gitignore as an allow-list: only README.md, assets/ and .gitignore go into the repository; journal.md, specs/, the assistant's files and .chats/ stay local.");
      }
    } else if (args[0] === "--published") {
      const [link, repo, commit] = [option("published"), option("repo"), option("commit")];
      const branch = option("branch") ?? "main";
      if (!/^https?:\/\/\S+$/.test(link ?? "") || !/^[\w.-]+\/[\w.-]+$/.test(repo ?? "") || !/^[0-9a-f]{7,40}$/i.test(commit ?? "")) throw new Error(`a link, --repo <owner/name> and --commit <hash> are needed\n${usage}`);
      const result = gate(source, dir);
      if (!result.open) throw new Error(`the gate is closed:\n${result.reasons.map(reason => `- ${reason}`).join("\n")}`);
      const unit = result.journal.units.find(item => item.n === "1");
      if (result.rule === "quick" && !unit?.approved && !args.includes("--approved")) throw new Error("unit 1 is not approved – add --approved when the instructor approved it with the publish form");
      const now = currentDate(dir);
      let text = recordPublication(source, { link, repo, commit, branch, day: isoDate(now) });
      const contact = option("contact");
      if (args.includes("--contact") && !/^\S+@\S+\.\S+$/.test(contact ?? "")) throw new Error("--contact needs an e-mail address");
      if (contact) text = recordContact(text, contact);
      if (args.includes("--approved")) text = approveUnit(text, 1, { projectDir: dir, now });
      const quick = result.rule === "quick";
      const words = quickWords(loadPacks().find(pack => String(pack.language ?? "").slice(0, 2).toLowerCase() === result.journal.language) ?? null);
      text = deriveText(text, dir, data => { if (quick) data.subtitle = words.subtitlePublished.replace("{title}", data.title ?? ""); });
      const notes = writeChecked(file, text, "publish-page.mjs");
      console.log(`Publication recorded – one write: ## Publishing (https://github.com/${repo}, ${branch}, commit ${commit})${args.includes("--approved") ? ", the approval of unit 1" : ""} and the overview.`);
      if (!quick) console.log("Subtitle (not derived): rewrite it when it still speaks of publishing as the next step (tasks/update-dashboard.md).");
      if (notes) console.log(notes);
    } else {
      console.error(usage);
      process.exit(2);
    }
  } catch (error) {
    console.error(`publish-page: ${error.message} – nothing was written`);
    process.exit(2);
  }
}
