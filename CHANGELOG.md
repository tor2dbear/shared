# Changelog

All notable changes to the shared rules. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html): a **major** version is a rule or a
workflow input that projects must act on, a **minor** a new rule or check, a **patch** a
clarification. `package.json`'s `version` is the single source of truth.

## [Unreleased]

### Added

- **A design rule** (`rules/design.md`): tokens by role with shared names (`--bg`, `--surface`, `--ink`, `--ink-2`, `--ink-3`, `--line`, `--accent`), flat until themes call for layers; text sizes from a named scale, the names the project's own, set with `font-size` (never in the `font` shorthand), with a test that fails on a loose size; light and dark from the start; and the device rules every interface gets right – hover for pointers, 16px fields, `:focus-visible`, reduced motion, safe areas, `dvh`, 44px targets, the top layer, `min-width: 0`. New projects start on it: the starter's stylesheet uses the role names and a scale, and its test suite checks for loose sizes. An existing project follows it in what it adds; its own names and theme attribute stand until its system is reworked, and it fixes – or names under its local deviations – any of the device rules it falls short of.

## [1.4.0] — 2026-12-17

Every release is tagged by CI: no release waits for someone to tag it by hand.

### Changed

- **Every release is tagged by CI.** A repo with no deploy job to follow – one that deploys nothing, like tor2dbear/ui, or one deployed by Workers Builds or Pages – calls the release workflow after its tests on a merge to `main`, instead of being tagged by hand. New projects start with the job, and their gate no longer cancels a run on `main`. Projects with a release by hand act on it: add the job (the rule shows it) and drop the deviation.

## [1.3.0] — 2026-12-16

Planning stops waiting for review: pucks go straight to `main`. Analytics gets a rule, and new
projects clean up merged branches.

### Added

- Analytics: Cloudflare Web Analytics is off by default across the tor2dbear.com zone. The Cloudflare rule says what every project gets without a script (server-side traffic counts, and their limits), and how a project with a concrete need opts in with its own beacon, named as a local deviation.
- `new-project` has GitHub delete a branch once its pull request is merged, and the git rule says how an older repo turns the same setting on.

### Changed

- Planning goes straight to `main`: a commit that only adds pucks or changes an open puck's plan needs no branch, pull request or review. Closing, renaming or deleting a puck still goes through a PR, and the project's puck check runs before the push. Projects act on it: a repo where a push to `main` deploys at a cost says so under local deviations, and the roadmap repo's deviation shrinks to what its board writes outside this rule (closing a puck).

## [1.2.0] — 2026-12-06

Dependencies get a rule: a bot proposes updates on a schedule, and the gate decides.

### Added

- A rule for dependencies: Dependabot in every repo (GitHub Actions always, npm where there is a `package.json`), monthly and grouped, and what a dependency PR needs before it is merged. New projects start with it.

## [1.1.0] — 2026-12-05

A new project now starts from the same repo as the rules, and starts set up by them.

### Added
- The project starter and `new-project` moved here from the workshop repo, so a new project
  starts from the same place as the rules. The starter now arrives set up: `AGENTS.md`,
  `CLAUDE.md`, `CHANGELOG.md`, a `version`, the fleet checks in its gate, and the rules
  vendored in `.shared/`.
- `scripts/check-starter`, run in CI, scaffolds a throwaway project and checks all of that.

### Changed
- Starting a project and Cloudflare carry two details from the workshop's old CONVENTIONS.md:
  why `new-project` cannot connect a repo itself, and the per-PR preview alias.

## [1.0.1] — 2026-12-05

The fleet check stops asking for links that cannot exist.

### Fixed
- The fleet check asked for a reference link on every version, also versions from before a repo
  tagged its releases, which have nothing to link to. Now it asks for one on every tagged version
  and on the newest release.

## [1.0.0] — 2026-12-05

The first version: the rules that were spread over the projects' CLAUDE.md files and the
workshop's CONVENTIONS.md, in one place, tool-neutral.

### Added
- Rules for git and pull requests, the review chain and its review lens, versioning and
  changelog, Cloudflare, the roadmap, starting a project, and language.
- Adapters mapping the review chain onto Claude Code and Codex.
- `fleet-checks`, a reusable workflow for every repo's merge gate: the vendored `.shared/` copy
  is untouched, the changelog agrees with `package.json` and the tags, and a Worker serving the
  repository root does not serve the agent notes.
- `release`, a reusable workflow that tags and releases a new version after the deploy – the
  job Margin and frames each carried a copy of.
- `scripts/sync.mjs`, which vendors the rules into a project checkout.

[Unreleased]: https://github.com/tor2dbear/shared/compare/v1.4.0...HEAD
[1.4.0]: https://github.com/tor2dbear/shared/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/tor2dbear/shared/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/tor2dbear/shared/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/tor2dbear/shared/compare/v1.0.1...v1.1.0
[1.0.1]: https://github.com/tor2dbear/shared/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/tor2dbear/shared/releases/tag/v1.0.0
