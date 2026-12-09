# Contributing to Askly

Thank you for considering a contribution. Askly is an open-source AI support
agent (GNU GPL v3.0; see [LICENSE](LICENSE)) and a new contributor should be
able to clone, run, understand, and verify the project without asking anyone.

By participating you agree to follow the
[Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to contribute

- Report bugs or request features by opening a GitHub issue on
  [senutpal/askly](https://github.com/senutpal/askly). Include reproduction
  steps, expected vs. actual behavior, and your environment.
- Fix bugs or improve documentation with a pull request.
- Report security vulnerabilities privately; see [SECURITY.md](SECURITY.md).
  Never open a public issue for an unfixed vulnerability.

There are no contribution quotas, starter-label requirements, or invented
"first-timer" workflows; pick an open issue or propose one.

## Development setup

Prerequisites:

- Node.js `22.14.0` (pinned in [`.nvmrc`](.nvmrc); `engines` requires
  `>=22.14.0`).
- pnpm `10.4.1` (pinned as `packageManager`; `engines` requires `>=10`).
- For the full app, Clerk, Convex, and AI provider keys. The
  [environment reference](docs/environment.md) is canonical; start from
  [`.env.example`](.env.example) and `packages/backend/convex/.env.example`.
  Never commit real secrets.

```bash
git clone https://github.com/senutpal/askly.git
cd askly
pnpm install
pnpm setup:hooks
pnpm dev
```

`pnpm setup:hooks` points Git's `core.hooksPath` at `scripts/hooks` in your
local clone. The pre-commit hook runs
`biome ci --error-on-warnings --no-errors-on-unmatched` on staged files only.

### Zero-key preview

```bash
pnpm demo
```

serves a local seeded preview without Clerk, Convex, or AI provider keys; no
production data is touched. See `README.md`.

### Backend

The Convex backend lives in `packages/backend`. Run `pnpm dev` in that package
(`convex dev`) against your own Convex project; backend secrets are set with
`convex env set` or in the Convex dashboard (see `docs/environment.md`).

## Repository layout

See [ARCHITECTURE.md](ARCHITECTURE.md) for the workspace map and data flow.
Key policy docs:

- [docs/environment.md](docs/environment.md) — environment variables.
- [docs/branch-hygiene.md](docs/branch-hygiene.md) — branch policy.
- [docs/code-budget.md](docs/code-budget.md) — 300-line source budget.
- [docs/feature-freeze.md](docs/feature-freeze.md) — freeze state and guard.
- [docs/evals.md](docs/evals.md) — golden sets and the static eval gate.
- [docs/oss-strategy.md](docs/oss-strategy.md) — GPL-3.0 licensing, the
  open-core boundary, and contributor licensing expectations.
- [TESTING.md](TESTING.md) — no tests by policy; what to run instead.

## Hard rules for every change

These come from the project constraints; CI enforces most of them.

1. **No tests.** No test files, no test scripts, no test dependencies. See
   [TESTING.md](TESTING.md).
2. **No new dependencies** without owner approval. Do not change
   `package.json` dependency lists or `pnpm-lock.yaml` to add packages.
3. **No hand-written comments** in source files. Generated files and
   functional directives (for example `biome-ignore`, JSX `@type`, triple-slash
   references, source maps) are exempt; enforced by `pnpm check:comments`.
4. **Source files stay under 300 lines** (`.ts`, `.tsx`; generated and test
   files exempt). Existing over-budget files are grandfathered in
   `docs/file-budget-allowlist.json`, which may only shrink; enforced by
   `pnpm check:file-size`. See `docs/code-budget.md`.
5. **Small files, one responsibility.**
6. **Never commit agent tooling files**: `.agents/`, `.claude/`, `opencode.json`,
   `AGENTS.md`, `CLAUDE.md`, `skills-lock.json` (and other editor/agent files
   listed in `.gitignore`); enforced by `pnpm check:agent-files`.
7. **Never commit secrets**; `pnpm check:secrets` scans tracked files.
8. **Keep generated files generated** (for example `packages/backend/convex/_generated`,
   `apps/web/next-env.d.ts`); regenerate rather than editing by hand.

## Style

Formatting and linting are Biome (`biome.json`; tabs, double quotes, LF).
Do not hand-format; run `pnpm lint:fix` or `pnpm format`. There is no
hand-written-comment allowance, so put explanation in names, structure, docs,
or commit messages. No TypeScript `any`; keep `noUncheckedIndexedAccess`
semantics intact (see `docs/lint-baseline.md`, `docs/tooling-decisions.md`).

## Branching

- Short-lived task branches; one pull request per task; delete the branch after
  merge. See `docs/branch-hygiene.md`.
- Check `docs/feature-freeze.md`: when the freeze is active, no new feature
  branches or feature PRs. Current state is in
  `docs/feature-freeze.state.json`; `pnpm check:freeze` reports it.
- Run `git remote prune origin` after remote branches are deleted.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/) subjects:
`type(scope): summary`, imperative mood, no trailing period. Common types:
`feat`, `fix`, `docs`, `chore`, `refactor`, `style`, `perf`, `build`, `ci`
(no `test` type is used — there are no tests, by policy).
Example: `docs: add root contributor docs (P6-01)`. One logical change per
commit; small PRs.

## Verification

Before opening a pull request, run the full local gate:

```bash
pnpm check
```

`pnpm check` = `pnpm lint` (`biome ci --error-on-warnings .`) +
`pnpm typecheck` (`turbo typecheck`, `tsc --noEmit` per workspace) +
`pnpm check:comments` + `pnpm check:api-reference`.

`pnpm generate:api-reference` refreshes the generated public-endpoint manifest
used by the API reference page; run it after adding or removing a public
Convex function.

CI (`.github/workflows/ci.yml`) additionally runs, in order:

```bash
pnpm lint
pnpm typecheck
pnpm build
pnpm check:audit
pnpm check:agent-files
pnpm check:comments
pnpm check:api-reference
pnpm check:evals
pnpm check:file-size --ref origin/main
```

with CI env `NEXT_PUBLIC_CONVEX_URL=https://example.convex.cloud` and
`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_Y2xlcmsuZXhhbXBsZS5jbGVyay5hY2NvdW50cy5kZXYk`.
CI uses `pnpm install --frozen-lockfile` on Node `.nvmrc` (`22.14.0`).

Useful local guards not in `pnpm check` (some are in CI):

```bash
pnpm check:audit
pnpm check:agent-files
pnpm check:secrets
pnpm check:positioning
pnpm check:freeze
pnpm check:file-size --ref origin/main
pnpm check:evals
```

A pull request must be green on `pnpm check` plus CI. Typecheck and Biome are
the minimum before opening it. No test step exists, by policy.

## Releases

`CHANGELOG.md` follows Keep a Changelog; entries are recorded under
`[Unreleased]`. There are no released versions or tags yet. See the release
process at the end of `CHANGELOG.md`; releases are cut from `main` with a `v*`
tag and `.github/workflows/release.yml`.
