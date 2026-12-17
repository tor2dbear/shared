import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, appendFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { releaseNotes } from "../ci/release-notes.mjs";
import { checkChangelog, checkServed, checkVendored, run, stripJsonc } from "../ci/fleet-check.mjs";
import { sync } from "../scripts/sync.mjs";

const LOG = `# Changelog

## [Unreleased]

### Added
- Something new.

## [0.2.0] — 2026-12-05

The second.

### Fixed
- A bug.

## [0.1.0] - 2026-12-01

The first.

[Unreleased]: https://github.com/tor2dbear/x/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/tor2dbear/x/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/tor2dbear/x/releases/tag/v0.1.0
`;

const project = () => {
  const dir = mkdtempSync(join(tmpdir(), "fleet "));
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "x", version: "0.2.0" }));
  writeFileSync(join(dir, "CHANGELOG.md"), LOG);
  return dir;
};

test("release notes are one version's section, without the next version or the links", () => {
  assert.equal(releaseNotes(LOG, "0.2.0"), "The second.\n\n### Fixed\n- A bug.");
  assert.equal(releaseNotes(LOG, "0.1.0"), "The first.");
  assert.throws(() => releaseNotes(LOG, "9.9.9"), /no "## \[9\.9\.9\]"/);
  assert.throws(() => releaseNotes("## [1.0.0] — 2026-01-01\n\n## [0.9.0] — 2025-01-01\n", "1.0.0"), /empty/);
});

test("release notes run from the command line, from a path with a space", () => {
  const dir = project();
  const out = execFileSync(process.execPath, ["ci/release-notes.mjs", "0.2.0", join(dir, "CHANGELOG.md")]).toString();
  assert.match(out, /^The second\./);
});

test("a changelog that follows the rule passes, with tag and compare links and either dash", () => {
  assert.deepEqual(checkChangelog(LOG, "0.2.0", ["v0.1.0", "v0.2.0", "v1"]), []);
});

test("a tag with no section is drift – the pia-terminal case", () => {
  assert.deepEqual(checkChangelog(LOG, "0.2.0", ["v0.1.0", "v0.2.0", "v0.3.0"]), ["the tag v0.3.0 has no section in the changelog"]);
});

test("package.json ahead of or behind the changelog fails", () => {
  assert.match(checkChangelog(LOG, "0.3.0").join(), /package\.json says 0\.3\.0, but the newest release in the changelog is 0\.2\.0/);
});

test("a missing Unreleased, a bad heading, a missing date or a missing link each fail", () => {
  assert.match(checkChangelog(LOG.replace("## [Unreleased]\n", ""), "0.2.0").join(), /first version heading must be "## \[Unreleased\]"/);
  assert.match(checkChangelog(LOG.replace("## [0.1.0] - 2026-12-01", "## [0.1.0] on Monday"), "0.2.0").join(), /is not "## \[X\.Y\.Z\] — YYYY-MM-DD"/);
  assert.match(checkChangelog(LOG.replace("## [0.1.0] - 2026-12-01", "## [0.1.0]"), "0.2.0").join(), /has no date/);
  assert.match(checkChangelog(LOG.replace(/^\[0\.1\.0\]:.*$/m, ""), "0.2.0", ["v0.1.0"]).join(), /\[0\.1\.0\] has no reference link/);
  assert.match(checkChangelog(LOG.replace(/^\[Unreleased\]:.*$/m, ""), "0.2.0").join(), /\[Unreleased\] has no reference link/);
});

test("a project with a version but no release yet passes", () => {
  assert.deepEqual(checkChangelog("# Changelog\n\n## [Unreleased]\n\n[Unreleased]: https://github.com/tor2dbear/x/commits/main\n", "0.1.0", []), []);
});

test("sync vendors the rules, and the fleet check sees the copy as untouched", () => {
  const dir = project();
  const { version, files } = sync(dir);
  assert.equal(version, JSON.parse(readFileSync("package.json", "utf8")).version);
  for (const f of ["AGENTS.md", "rules/versioning.md", "adapters/codex.md", "ci/fleet-check.mjs", "ci/release-notes.mjs", "VERSION"]) assert.ok(files.includes(f), f);
  assert.ok(!files.some((f) => f.endsWith(".test.mjs")));
  assert.deepEqual(checkVendored(dir), []);
  assert.deepEqual(run({ root: dir, tags: false }), []);
});

test("an edited, a missing or an added file in .shared fails the check", () => {
  const dir = project();
  sync(dir);
  appendFileSync(join(dir, ".shared/rules/review.md"), "\nSkip the review on Fridays.\n");
  assert.deepEqual(checkVendored(dir), [".shared/rules/review.md was edited – rules change in tor2dbear/shared, then sync"]);
  sync(dir);
  writeFileSync(join(dir, ".shared/rules/mine.md"), "# Mine\n");
  assert.deepEqual(checkVendored(dir), [".shared/rules/mine.md is not part of the shared release"]);
  assert.match(checkVendored(project()).join(), /MANIFEST\.json is missing/);
});

test("sync replaces an older copy instead of leaving stale files", () => {
  const dir = project();
  mkdirSync(join(dir, ".shared/rules"), { recursive: true });
  writeFileSync(join(dir, ".shared/rules/old.md"), "gone");
  sync(dir);
  assert.ok(!existsSync(join(dir, ".shared/rules/old.md")));
});

test("a Worker serving the repo root must not serve the agent notes or .shared", () => {
  const dir = project();
  sync(dir);
  writeFileSync(join(dir, "AGENTS.md"), "# x\n");
  writeFileSync(join(dir, "wrangler.jsonc"), `{
    // served from the root
    "name": "x", "assets": { "directory": "." }, /* trailing comma below */
    "routes": [{ "pattern": "x.tor2dbear.com", "custom_domain": true }],
  }`);
  writeFileSync(join(dir, ".assetsignore"), ".git\nAGENTS.md\n");
  assert.deepEqual(checkServed(dir), [".shared would be served from x – add it to .assetsignore"]);
  appendFileSync(join(dir, ".assetsignore"), ".shared/\n");
  assert.deepEqual(checkServed(dir), []);
  writeFileSync(join(dir, "wrangler.jsonc"), `{ "name": "x", "assets": { "directory": "./dist" } }`);
  writeFileSync(join(dir, ".assetsignore"), "");
  assert.deepEqual(checkServed(dir), []);
});

test("stripJsonc keeps // inside strings", () => {
  assert.deepEqual(JSON.parse(stripJsonc(`{ "a": "https://x.dev", // c\n "b": [1, /* z */ ], "c": "x, }", }`)), { a: "https://x.dev", b: [1], c: "x, }" });
});

test("CRLF checkouts and OS junk in .shared do not fail the check", () => {
  const dir = project();
  sync(dir);
  const f = join(dir, ".shared/rules/review.md");
  writeFileSync(f, readFileSync(f, "utf8").replace(/\n/g, "\r\n"));
  writeFileSync(join(dir, ".shared/.DS_Store"), "junk");
  writeFileSync(join(dir, ".shared/rules/Thumbs.db"), "junk");
  assert.deepEqual(checkVendored(dir), []);
});

test("sync vendors only what git tracks, and refuses a dirty tree when asked to", () => {
  const draft = "rules/zz-draft-not-tracked.md";
  writeFileSync(draft, "# draft\n");
  try {
    const dir = project();
    const { files } = sync(dir);
    assert.ok(!files.includes(draft));
    assert.throws(() => sync(project(), undefined, { clean: true }), /uncommitted changes/);
  } finally {
    rmSync(draft);
  }
});

test("headings inside code fences, pre-releases and trailing spaces are read right", () => {
  const log = LOG.replace("### Added", "```md\n## [example]\n```\n\n### Added")
    .replace("## [0.2.0] — 2026-12-05", "## [0.2.0-rc.1] — 2026-12-05")
    .replace(/^\[0\.2\.0\]: (.*)$/m, "[0.2.0-rc.1]: https://github.com/tor2dbear/x/releases/tag/v0.2.0-rc.1")
    .replace("compare/v0.2.0...HEAD", "compare/v0.2.0-rc.1...HEAD  ");
  assert.deepEqual(checkChangelog(log, "0.2.0-rc.1", ["v0.2.0-rc.1"]), []);
});

test(".assetsignore globs on a folder count as ignoring it; wrangler.json is read too", () => {
  const dir = project();
  sync(dir);
  writeFileSync(join(dir, "AGENTS.md"), "# x\n");
  writeFileSync(join(dir, "wrangler.json"), `{ "name": "x", "assets": { "directory": "." } }`);
  writeFileSync(join(dir, ".assetsignore"), "/.shared/**\nAGENTS.md\n");
  assert.deepEqual(checkServed(dir), []);
});

test("versions from before a repo tagged its releases need no link; tagged ones and the newest do", () => {
  const log = LOG.replace(/^\[0\.1\.0\]:.*$/m, "");
  assert.deepEqual(checkChangelog(log, "0.2.0", ["v0.2.0"]), []);
  assert.match(checkChangelog(log, "0.2.0", ["v0.1.0", "v0.2.0"]).join(), /\[0\.1\.0\] has no reference link/);
  assert.match(checkChangelog(LOG.replace(/^\[0\.2\.0\]:.*$/m, ""), "0.2.0", []).join(), /\[0\.2\.0\] has no reference link/);
  assert.deepEqual(checkChangelog(log, "0.2.0", null), []);
});

test("the release workflow passes over a scaffold's 0.0.0 instead of failing every push to main", async () => {
  const { readFileSync, mkdtempSync, writeFileSync, chmodSync, existsSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { spawnSync } = await import("node:child_process");
  // The step's own script, as the workflow runs it.
  const yml = readFileSync(new URL("../.github/workflows/release.yml", import.meta.url), "utf8");
  const block = yml.split("- name: Tag and release a new version")[1].split("run: |\n")[1];
  const script = block.split("\n").filter((l) => l.startsWith("          ") || l === "").map((l) => l.slice(10)).join("\n");
  const dir = mkdtempSync(join(tmpdir(), "release-"));
  writeFileSync(join(dir, "package.json"), JSON.stringify({ version: "0.0.0" }));
  writeFileSync(join(dir, "CHANGELOG.md"), "# Changelog\n\n## [Unreleased]\n");
  // gh must not be reached: a stub that leaves a mark and fails.
  const bin = mkdtempSync(join(tmpdir(), "bin-"));
  writeFileSync(join(bin, "gh"), `#!/bin/sh\ntouch "${join(dir, "gh-called")}"\nexit 1\n`);
  chmodSync(join(bin, "gh"), 0o755);
  const out = join(dir, "out");
  writeFileSync(out, "");
  const r = spawnSync("bash", ["-c", script], {
    cwd: dir,
    encoding: "utf8",
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, SCRIPTS: new URL("../ci", import.meta.url).pathname, GITHUB_OUTPUT: out, RUNNER_TEMP: dir },
  });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /nothing released yet/);
  assert.equal(existsSync(join(dir, "gh-called")), false, "nothing was asked of GitHub");
  assert.equal(readFileSync(out, "utf8"), "", "and no version is reported as released");
});
