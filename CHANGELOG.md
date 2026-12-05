# Changelog

All notable changes to the shared rules. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html): a **major** version is a rule or a
workflow input that projects must act on, a **minor** a new rule or check, a **patch** a
clarification. `package.json`'s `version` is the single source of truth.

## [Unreleased]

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

[Unreleased]: https://github.com/tor2dbear/shared/compare/v1.0.1...HEAD
[1.0.1]: https://github.com/tor2dbear/shared/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/tor2dbear/shared/releases/tag/v1.0.0
