# Lint baseline

This file records the current lint baseline so strict rules can be rolled out
incrementally without regressing the codebase.

## Measurement

- Tool: Biome 2.3.7 (`@biomejs/biome`), pinned in the root `devDependencies`.
- Measured: 2026-11-30, on `main` at commit `7973670`.
- Command:

  ```sh
  pnpm exec biome ci --formatter-enabled=false --assist-enabled=false --reporter=json .
  ```

- Scope: 379 files scanned (0 changed).
- Result: **4 diagnostics total** — 4 warnings, 0 errors, 0 infos.

Counts are taken from `diagnostics[].category` in the JSON report; the report's
`summary` confirms `warnings: 4` and `errors: 0`. The `--reporter=json` output is
experimental and may change between Biome releases, so re-measure with the same
version before treating a diff as real.

## Baseline by rule

| Rule                               | Count | Severity | File                                           |
| ---------------------------------- | ----: | -------- | ---------------------------------------------- |
| `lint/complexity/useOptionalChain` |     1 | warning  | `packages/ui/src/components/splash-cursor.tsx` |
| `lint/correctness/noUnusedImports` |     1 | warning  | `packages/ui/src/components/splash-cursor.tsx` |
| `lint/style/noNonNullAssertion`    |     1 | warning  | `packages/ui/src/components/magnetic-link.tsx` |
| `lint/suspicious/noDocumentCookie` |     1 | warning  | `packages/ui/src/components/sidebar.tsx`       |
| **Total**                          | **4** |          |                                                |

These are the four known warnings in `packages/ui/src/components`, currently
tolerated by the `overrides` in `biome.json`.

## Rollout rule

- A PR must never increase the count for any rule in this table. Counts may only
  stay the same or go down.
- A new strict rule is enabled with its current count recorded here first, then
  that count is driven to zero and held at zero. A rule at zero stays at zero.
- Updating a count means lowering it in a dedicated commit that records the new
  numbers. Raising a count is a regression, not a baseline update.
- To check a PR, run the measurement command above and compare the per-rule
  counts against the table. Any increase blocks the PR.
