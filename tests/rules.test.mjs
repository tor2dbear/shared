// The rules as documents: every relative link resolves, and the index names every rule.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";

const docs = ["AGENTS.md", "README.md", ...readdirSync("rules").map((f) => `rules/${f}`), ...readdirSync("adapters").map((f) => `adapters/${f}`)];

test("every relative link in the rules points at a file that exists", () => {
  const broken = [];
  for (const doc of docs) {
    const text = readFileSync(doc, "utf8").replace(/```[\s\S]*?```/g, "");
    for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      const path = join(dirname(doc), target.split("#")[0]);
      if (!existsSync(path)) broken.push(`${doc} → ${target}`);
    }
  }
  assert.deepEqual(broken, []);
});

test("AGENTS.md links every rule and every adapter", () => {
  const index = readFileSync("AGENTS.md", "utf8");
  for (const f of readdirSync("rules")) assert.ok(index.includes(`rules/${f}`), `AGENTS.md does not link rules/${f}`);
  for (const f of readdirSync("adapters")) assert.ok(index.includes(`adapters/${f}`), `AGENTS.md does not link adapters/${f}`);
});

test("the rules name no tool's commands – those belong in adapters/", () => {
  for (const f of readdirSync("rules")) {
    const text = readFileSync(`rules/${f}`, "utf8");
    assert.doesNotMatch(text, /\/(code-review|security-review|simplify)\b|@codex/, `rules/${f} names a tool's command`);
  }
});

test("the workflows call the vendored scripts that sync ships", () => {
  for (const wf of ["fleet-checks.yml", "release.yml"]) {
    const text = readFileSync(`.github/workflows/${wf}`, "utf8");
    assert.match(text, /workflow_call:/);
    assert.match(text, /default: \.shared\/ci/);
  }
  assert.match(readFileSync(".github/workflows/fleet-checks.yml", "utf8"), /fleet-check\.mjs/);
  assert.match(readFileSync(".github/workflows/release.yml", "utf8"), /release-notes\.mjs/);
  assert.ok(existsSync("ci/fleet-check.mjs") && existsSync("ci/release-notes.mjs"));
});

test("the workflows pass the scripts only flags that 1.0.0's scripts know", () => {
  // Projects run the @v1 workflows against their own vendored scripts, which may be 1.0.0.
  const known = { "fleet-check.mjs": ["--root", "--no-changelog", "--no-tags", "--no-vendored"] };
  for (const wf of ["fleet-checks.yml", "release.yml"]) {
    const text = readFileSync(`.github/workflows/${wf}`, "utf8");
    for (const flag of text.match(/--[a-z][a-z-]+/g) || []) {
      if (/^--(verify-tag|title|notes-file|exit-code|tags|force)$/.test(flag)) continue; // git/gh flags
      assert.ok(known["fleet-check.mjs"].includes(flag), `${wf} passes ${flag}, unknown to fleet-check 1.0.0`);
    }
  }
});

test("the Claude Code imports in the README and the adapter are the same", () => {
  const block = (f) => readFileSync(f, "utf8").match(/@\.shared\/AGENTS\.md[\s\S]*?@AGENTS\.md/)[0].replace(/^ +/gm, "");
  assert.equal(block("README.md"), block("adapters/claude-code.md"));
});
