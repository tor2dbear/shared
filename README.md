# tor2dbear/shared

The rules every `tor2dbear` project follows, and the CI building blocks that enforce them.
Tool-neutral: written for people and for any agent, with adapters for Claude Code and Codex.

Start with **[AGENTS.md](AGENTS.md)** — the rules in short, and how a project deviates.

```
AGENTS.md          the index: the rules in short, precedence, how to change one
rules/             the rules in full
adapters/          the steps mapped onto each tool (Claude Code, Codex)
ci/                scripts the shared workflows run, vendored into each project
.github/workflows/ fleet-checks.yml and release.yml (reusable), ci.yml (this repo's own)
scripts/sync.mjs   vendors the rules into a project checkout
scripts/new-project  scaffolds, verifies and registers a new project from starter/
scripts/check-starter  proves the starter still produces a project that is set up
starter/           the template every new project starts from
fleet.json         which repos take part
```

## How a project takes part

1. **Vendor the rules:** `node scripts/sync.mjs ../<project>` writes `.shared/` in the checkout
   — `AGENTS.md`, `rules/`, `adapters/`, `ci/`, `VERSION` and a `MANIFEST.json` of hashes.
   Commit it. Nobody edits it by hand; the fleet check fails if anyone does.
2. **Point at it.** The project's `AGENTS.md` opens with

   ```markdown
   > **Shared rules:** this repo follows the tor2dbear shared rules, vendored in
   > [`.shared/`](.shared/AGENTS.md). Read `.shared/AGENTS.md` first; this file adds what is
   > particular to <project>, and `## Local deviations` at the end says where it differs.
   ```

   and its `CLAUDE.md` is only imports:

   ```markdown
   @.shared/AGENTS.md
   @.shared/adapters/claude-code.md
   @.shared/rules/git-and-pr.md
   @.shared/rules/review.md
   @.shared/rules/versioning.md
   @AGENTS.md
   ```

3. **Gate on it.** In the pull-request workflow:

   ```yaml
   jobs:
     fleet:
       uses: tor2dbear/shared/.github/workflows/fleet-checks.yml@v1
   ```

4. **Release with it**, when the project deploys from CI:

   ```yaml
     release:
       needs: deploy
       if: github.event_name == 'push' && github.ref == 'refs/heads/main' && needs.deploy.outputs.deployed == 'true'
       permissions:
         contents: write
       uses: tor2dbear/shared/.github/workflows/release.yml@v1
   ```

5. A repo serving its root from a Worker lists `.shared`, `AGENTS.md` and `CLAUDE.md` in
   `.assetsignore`.

## Releasing this repo

Same rule as everywhere ([rules/versioning.md](rules/versioning.md)): PRs add a line under
`## [Unreleased]`, a release is its own PR. CI tags `vX.Y.Z`, creates the release and moves the
major tag (`v1`) that projects pin. Then sync the projects: one PR each, titled
`Shared rules vX.Y.Z`, so every project accepts the change in review.

A **major** version is a change projects must act on (a renamed workflow input, a rule that
makes a currently green repo red); bump the `@v1` pins in the same sync round.

## Keep this repo public

Public repos (frames, cadence, roadmap, …) may only call workflows in public repos, so a private
`shared` would stop their CI from starting at all. Privacy would buy nothing either: every
project commits the rules in `.shared/`, public projects included.

## Order of things on a fresh start

A `uses: …@v1` that cannot be resolved rejects the whole workflow file, not one job. So:
create the repo, push `main`, wait for CI to tag `v1.0.0` and `v1`, and only then push a
project branch that calls the workflows.

## The scripts and the workflows

The `@v1` workflows run the *project's* vendored `.shared/ci/` scripts, which may be an older
1.x than the workflow. So within a major, the scripts' command lines only grow: no flag is
removed or changes meaning, and a workflow never passes a flag that 1.0.0's scripts lack
(`tests/rules.test.mjs` holds the list).

## Development

`npm test` — the scripts, the workflows' wiring, and that every link in the rules resolves.
`./scripts/check-starter` — scaffold a throwaway project and check it (slow: it installs and
builds); CI runs both.
