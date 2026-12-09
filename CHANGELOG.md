# Changelog

All notable changes to this project are documented in this file. The format is
based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

There are no released versions or tags yet, so every change recorded here is
under `[Unreleased]`. Entries are grouped by the phase that landed them.

## [Unreleased]

### Added

- **Docs** — Bengali README (`README.bn.md`) and a three-language switcher
  across the English, Hindi, and Bengali READMEs.
- **Evals** — Bengali (`bn`) golden set with grounded and refusal cases,
  Bengali refusal markers in `evals/config.json`, and matching sample-run
  answers.
- **Phase 6** — Public privacy notice, terms of use, and changelog pages
  rendered from this file, plus consent links on the auth screens (P6-07).
- **Privacy** — Bounded, durable per-contributor tracking for
  `unansweredQuestions`: a `unansweredQuestionContributors` table keeps each
  visitor contribution separately instead of overwriting contributor identity;
  per-visitor erasure subtracts only the erased contributor, recomputes
  counts/phrasing, drops empty aggregates, scrubs rebuild digest items from
  live sources, rejects in-flight writes after erasure via a durable
  `erasedContributors` tombstone, tracks every distinct contributor without
  silent data loss (no contributor cap; counts preserved and every contributor
  remains erasable; bounded batched reads via `UNANSWERED_CONTRIBUTOR_LIMIT`),
  retains other visitors when erasing identity on a legacy aggregate (scrubs
  the erased identity instead of deleting the aggregate), conservatively drops
  unattributable legacy `untrackedCount`/phrasing on erasure while retaining
  independently attributable tracked contributions, rechecks the tombstone
  inside the write transaction against late writes, handles unmatchable legacy
  rows conservatively without claiming attribution, and ships a bounded
  `system.migrations.backfillUnansweredContributors` backfill.

### Added

- **Phase 6** — Root contributor docs: `CONTRIBUTING.md`, `ARCHITECTURE.md`,
  `TESTING.md` (states no tests by policy), `CODE_OF_CONDUCT.md`, alongside
  existing `SECURITY.md` and this changelog (P6-01).
- **Phase 6** — Community contribution paths in `CONTRIBUTING.md` for language
  packs, eval golden sets, and knowledge/channel connectors, with three
  starter issues (P6-14).
- **Phase 0** — Canonical positioning constants in `packages/shared`, reused by
  web metadata, docs, and backend support-agent prompts (p0-06).
- **Phase 0** — Zod environment validation schemas with startup validation for
  web and widget, plus canonical environment examples (p0-07).
- **Phase 0** — Zero-dependency secret scan exposed as `pnpm check:secrets`, a
  security policy with disclosure process, and audit triage notes (p0-03,
  p0-09).
- **Phase 0** — Feature freeze policy and `pnpm check:freeze` guard (p0-10).
- **Phase Q** — Staged-file Biome pre-commit hook and `pnpm setup:hooks`
  (Q-10).

### Changed

- **Docs** — Community contribution paths no longer link the closed Urdu and
  Tamil starter issues; README and eval coverage is stated as English, Hindi,
  and Bengali.
- **Phase 6** — Aligned `license`/`repository`/`private` metadata on every
  workspace `package.json` to GPL-3.0 (was `PROPRIETARY` in
  `packages/typescript-config`) and recorded the open-core decision in
  `docs/oss-strategy.md` (P6-13).
- **Phase 0** — Reframed README and documentation as a generic support
  platform and added a positioning guard script, `pnpm check:positioning`
  (p0-06).
- **Phase 0** — Pinned the Node 22 baseline in `.nvmrc` and `engines` (p0-08).
- **Phase 0** — Recorded branch hygiene policy and verification steps (p0-04).
- **Phase Q** — Recorded the lint baseline and tooling decisions: do not adopt
  oxlint, keep `noUncheckedIndexedAccess` enabled (Q-01, Q-13).

### Fixed

- **Phase 0** — Patched `next`/`react` advisories and the Clerk route
  protection bypass (p0-01, p0-02).

### Removed

- **Phase Q** — Deleted the unused `SplashCursor` component and its Biome
  lint override (Q-06).

## Release process

CI is being established in Q-09 and is not green yet. Do not create or push a
`v*` tag until Q-09's workflow passes on `main`. To cut a release:

1. Move the relevant `[Unreleased]` entries under a new
   `## [<version>] - <date>` section on `main`.
2. Push the matching `v<version>` tag. `.github/workflows/release.yml`
   re-runs the static checks and publishes a GitHub Release using that
   section's notes.
