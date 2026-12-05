# Testing

**No tests by policy.**

New work follows the project’s no-tests policy:

- **Do not add test files** (`*.test.*`, `*.spec.*`, `__tests__/`, `__mocks__/`,
  fixtures, snapshots, or eval-like test harnesses presented as tests).
- **Do not add test scripts** to any `package.json` (no `test`, `test:*`,
  `vitest`, `jest`, `playwright`, etc.).
- **Do not add test dependencies** (no `vitest`, `jest`, `@testing-library/*`,
  `convex-test`, `playwright`, `cypress`, etc.), which also means no lockfile
  churn for them. No new dependencies at all without owner approval.
- **Do not extend or rely on existing test files** (see note below).

If you find a bug, fix it and verify manually; do not encode it as a test.
Reviewers should reject any pull request that adds tests.

## What runs instead

Quality is enforced by static checks. The canonical local gate is:

```bash
pnpm check
```

which runs, in order:

1. `pnpm lint` — `biome ci --error-on-warnings .` (lint + formatting + assist).
2. `pnpm typecheck` — `turbo typecheck`, i.e. `tsc --noEmit` in every
   workspace that defines a `typecheck` script (`apps/web`, `apps/widget`,
   `apps/embed`, `@workspace/backend` on `convex/tsconfig.json`,
   `@workspace/shared`, `@workspace/ui`).
3. `pnpm check:comments` — `scripts/check-comments.mjs`; no hand-written
   comments in `*.ts/tsx/js/mjs/css` (functional directives and generated
   files exempt).
4. `pnpm check:api-reference` — `scripts/api-reference.mjs`; regenerates the
   public Convex endpoint manifest from source and rejects stale API names in
   docs and code.

CI (`.github/workflows/ci.yml`) runs the same static checks plus:

```bash
pnpm install --frozen-lockfile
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

CI builds with `NEXT_PUBLIC_CONVEX_URL=https://example.convex.cloud` and a
Clerk test publishable key; no Convex deployment or AI provider key is needed
for lint/typecheck/build.

Additional local guards (not a test step):

```bash
pnpm check:secrets
pnpm check:positioning
pnpm check:freeze
pnpm check:file-size
pnpm check:agent-files
pnpm check:audit
```

Release (`.github/workflows/release.yml`) re-runs `pnpm lint`, `pnpm typecheck`,
`pnpm build` on `v*` tags; **there is no test step, by policy.**

### Evals are not tests

`pnpm check:evals` validates the configuration and golden-set format in `evals/`;
it does not score answers. `pnpm eval` runs the separate deterministic scoring
CLI. See `docs/evals.md` for usage. Neither command authorizes adding test files.

## Pre-existing test files (not policy-compliant additions)

The repository currently contains two legacy Vitest suites,
`packages/backend/convex/lib/functions.test.ts` and
`packages/backend/convex/lib/aiSettings.test.ts`, and `@workspace/backend`
declares a `test` script (`vitest run`) with `vitest`/`convex-test`
devDependencies. These predate the no-tests policy. They are **not** part of
`pnpm check`, not run by CI, and not to be extended; new work must not add
tests. (They are still linted, typechecked, and counted by Biome; test files
are exempt from the 300-line budget.) Their removal is outside the scope of this document.

## Manual verification

Since there is no test step, verify behavior manually:

- `pnpm check` locally; CI green.
- `pnpm demo` — static HTML preview with seeded sample data, no
  Clerk/Convex/AI keys; `--no-serve` writes `.demo/preview.html`.
- `pnpm build`, then run the apps (`pnpm dev`; web `:3000`, widget `:3001`,
  embed `:3002`) against a real Clerk + Convex project with keys from
  `docs/environment.md`.
- `apps/web` exposes `GET /api/health` (`apps/web/app/api/health/route.ts`),
  returning `ok`/`degraded` and which required env vars are configured.
- Before committing, `pnpm check:secrets` (SECURITY.md).
