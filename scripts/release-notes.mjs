// Release notes for a version tag, built from Conventional Commit subjects since the previous tag.
// Output lines look like "- feature: Sign-in, invite only"; the landing page parses exactly this.
// Run: node scripts/release-notes.mjs v0.1.0 > notes.md   (the release workflow does this)
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const KIND = { feat: "feature", fix: "fix", perf: "performance", security: "security" };
// A scope that matters more to readers than the commit type.
const SCOPE_KIND = new Set(["security", "privacy"]);
// Scopes that only matter to us, even on a fix or feature.
const INTERNAL_SCOPES = new Set(["ci", "deps", "dev", "test", "docs"]);

/** @param {string[]} subjects newest first */
export function notesFromSubjects(subjects) {
  const lines = [];
  for (const s of subjects) {
    const m = s.match(/^(\w+)(?:\(([\w-]+)\))?!?:\s*(.+)$/);
    if (!m) continue;
    const [, type, scope, text] = m;
    const kind = scope && SCOPE_KIND.has(scope) ? scope : KIND[type];
    if (!kind || INTERNAL_SCOPES.has(scope)) continue; // chore, ci, docs, test, refactor… are not news for users
    lines.push(`- ${kind}: ${text[0].toUpperCase()}${text.slice(1)}`);
  }
  return lines.length ? lines.join("\n") + "\n" : "- ops: Maintenance release\n";
}

const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tag = process.argv[2];
  if (!tag) throw new Error("usage: release-notes.mjs <tag>");
  let range = tag;
  try {
    range = `${git("describe", "--tags", "--abbrev=0", `${tag}^`)}..${tag}`;
  } catch {
    // first tag: everything up to it
  }
  process.stdout.write(notesFromSubjects(git("log", "--format=%s", range).split("\n").filter(Boolean)));
}
