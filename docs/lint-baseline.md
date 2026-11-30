# Lint baseline

This file records the current lint baseline so strict rules can be rolled out
incrementally without regressing the codebase.

## Measurement

- Tool: Biome 2.3.7 (`@biomejs/biome`), pinned in the root `devDependencies`.
- Measured: 2026-11-30, on this branch at commit `58e82c9`.
- Command:

  ```sh
  pnpm exec biome ci --formatter-enabled=false --assist-enabled=false --reporter=json .
  ```

- Scope: 378 files scanned (0 changed).
- Result: **1 diagnostic total** — 1 warning, 0 errors, 0 infos.

Counts are taken from `diagnostics[].category` in the JSON report; the report's
`summary` confirms `warnings: 1` and `errors: 0`. The `--reporter=json` output is
experimental and may change between Biome releases, so re-measure with the same
version before treating a diff as real.

## Baseline by rule

| Rule                               | Count | Severity | File                                     |
| ---------------------------------- | ----: | -------- | ---------------------------------------- |
| `lint/suspicious/noDocumentCookie` |     1 | warning  | `packages/ui/src/components/sidebar.tsx` |
| `lint/style/noNonNullAssertion`    |     0 | error    | —                                        |
| **Total**                          | **1** |          |                                          |

`noNonNullAssertion` is enabled globally at `error` and held at zero. The
`useOptionalChain` and `noUnusedImports` warnings went away when Q-06 deleted
`splash-cursor.tsx`: the baseline fell from 4 to 2 there, then to 1 here.

## Rollout rule

- A PR must never increase the count for any rule in this table. Counts may only
  stay the same or go down.
- A new strict rule is enabled with its current count recorded here first, then
  that count is driven to zero and held at zero. A rule at zero stays at zero.
- Updating a count means lowering it in a dedicated commit that records the new
  numbers. Raising a count is a regression, not a baseline update.
- To check a PR, run the measurement command above and compare the per-rule
  counts against the table. Any increase blocks the PR.
