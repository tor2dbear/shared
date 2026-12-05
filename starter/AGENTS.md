# AGENTS.md — {{NAME}}

> **Shared rules:** this repo follows the tor2dbear shared rules, vendored in
> [`.shared/`](.shared/AGENTS.md). Read `.shared/AGENTS.md` first; this file adds what is
> particular to {{NAME}}, and `## Local deviations` at the end says where it differs.

{{BLURB}} Read [`README.md`](README.md) first; the plan lives as pucks in
[`roadmap/`](roadmap/).

## Principles

- (What every change to {{NAME}} must respect. Write them down as they are decided.)

## Tests

`npm test` (Vitest). `./scripts/check` is the merge gate CI runs on every pull request: the
roadmap pucks, the tests and the build.

## Security boundaries

- None yet. Name each one here as it appears — anything that takes in foreign content, holds a
  secret or changes what is served.

## Local deviations

None. Name a shared rule here, with the reason, the day {{NAME}} does it differently.
