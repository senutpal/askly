# Feature freeze

A feature freeze is in effect until the Phase Q static gates are green on `main`.

## Rule

Do not open a new feature branch or a feature pull request while the freeze is
active. Land only work that establishes, verifies, or repairs the gates.

The freeze state lives in [`feature-freeze.state.json`](./feature-freeze.state.json).
It is the single source of truth read by the guard.

## Scope

- Blocked: new feature branches, new feature PRs, and merging feature work into
  `main`.
- Exempt: the Phase 0 and Phase Q tasks that make the gates real, including this
  guard and Q-09's CI workflow, plus security hotfixes needed to keep `main`
  usable.

## Exit criteria

The freeze lifts only when all of the following hold on `main`:

1. Q-09's CI workflow exists under `.github/workflows/` and runs on `main` with
   no test step: `install --frozen-lockfile` → lint → typecheck → build → audit
   → agent-file guard → comment guard → file-size guard.
2. Every one of those checks passes on `main`.
3. The passing checks are required checks for `main` (branch protection), so a
   later commit cannot skip them.

Then set `active` to `false` in
[`feature-freeze.state.json`](./feature-freeze.state.json) in a commit on `main`.
The guard passes again and feature work may resume.

## Enforcement

Run `pnpm check:freeze` (or `node scripts/check-freeze`) locally and as a
required check in Q-09's CI workflow once it lands.

Exit codes:

- `0` — freeze lifted; feature work is allowed.
- `1` — freeze active; no new feature branches or PRs until the exit criteria
  are met.
- `2` — state could not be checked (missing, unreadable, or malformed state
  file); treat the freeze as active.

The guard fails closed: an unreadable state never counts as a green result.
