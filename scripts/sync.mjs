// Vendor the shared rules into a project checkout: replaces its `.shared/` with this repo's
// AGENTS.md, rules/, adapters/ and ci/ (scripts only), plus VERSION and MANIFEST.json, which
// the project's fleet check verifies. Touches nothing else in the project.
//
//   node scripts/sync.mjs [--allow-dirty] <checkout> [<checkout> …]
//
// --allow-dirty vendors the working tree even with uncommitted changes — for local scaffolds
// and tests only; a project's real copy is vendored from a committed release.
// Then, in each checkout: run its tests, commit on a branch ("Shared rules vX.Y.Z") and open a PR.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { sha256 } from "../ci/fleet-check.mjs";

const here = dirname(dirname(fileURLToPath(import.meta.url)));
export const VENDORED = ["AGENTS.md", "rules", "adapters", "ci"];

function walk(dir, base = dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p, base) : [relative(base, p).split("\\").join("/")];
  });
}

// The files a release consists of: what git tracks under VENDORED, never a stray .DS_Store or
// an untracked draft that happens to sit in the working tree.
export function releaseFiles(source = here, { clean = false } = {}) {
  const git = (...args) => execFileSync("git", args, { cwd: source, encoding: "utf8" });
  if (clean && git("status", "--porcelain", "--", ...VENDORED, "package.json").trim())
    throw new Error("sync: tor2dbear/shared has uncommitted changes – commit or stash them, or vendor a release");
  return git("ls-files", "-z", "--", ...VENDORED)
    .split("\0")
    .filter((f) => f && !/\.test\.mjs$/.test(f));
}

export function sync(target, source = here, { clean = false } = {}) {
  if (!existsSync(join(target, ".git")) && !existsSync(join(target, "package.json")))
    throw new Error(`sync: ${target} does not look like a project checkout`);
  const { version } = JSON.parse(readFileSync(join(source, "package.json"), "utf8"));
  const out = join(target, ".shared");
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const f of releaseFiles(source, { clean })) {
    mkdirSync(dirname(join(out, f)), { recursive: true });
    copyFileSync(join(source, f), join(out, f));
  }
  writeFileSync(join(out, "VERSION"), `${version}\n`);
  const files = {};
  for (const f of walk(out).sort()) files[f] = sha256(readFileSync(join(out, f)));
  writeFileSync(join(out, "MANIFEST.json"), JSON.stringify({ source: "tor2dbear/shared", version, files }, null, 2) + "\n");
  return { version, files: Object.keys(files) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const clean = !args.includes("--allow-dirty");
  const targets = args.filter((a) => a !== "--allow-dirty");
  if (!targets.length) {
    console.error("usage: node scripts/sync.mjs [--allow-dirty] <checkout> [<checkout> …]");
    process.exit(2);
  }
  for (const t of targets) {
    try {
      const { version, files } = sync(t, here, { clean });
      console.log(`${t}: .shared/ = tor2dbear/shared ${version} (${files.length} files)`);
    } catch (e) {
      console.error(e.message);
      process.exit(1);
    }
  }
}
