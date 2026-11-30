# Lint baseline

This file records the current lint baseline so strict rules can be rolled out
incrementally without regressing the codebase.

## Measurement

- Tool: Biome 2.3.7 (`@biomejs/biome`), pinned in the root `devDependencies`.
- Measured: 2026-11-30, on this branch at commit `77379ec`.
- Command:

  ```sh
  pnpm exec biome ci --formatter-enabled=false --assist-enabled=false --reporter=json .
  ```

- Scope: 381 files scanned (0 changed).
- Result: **0 diagnostics total** — 0 warnings, 0 errors, 0 infos.

Counts are taken from `diagnostics[].category` in the JSON report; the report's
`summary` confirms `warnings: 0`, `errors: 0`, and `infos: 0`. The `--reporter=json`
output is experimental and may change between Biome releases, so re-measure with
the same version before treating a diff as real.

## Baseline by rule

| Rule                               | Count | Severity | File |
| ---------------------------------- | ----: | -------- | ---- |
| `lint/suspicious/noDocumentCookie` |     0 | warning  | —    |
| `lint/style/noNonNullAssertion`    |     0 | error    | —    |
| **Total**                          | **0** |          |      |

`noNonNullAssertion` is enabled globally at `error` and held at zero. The
`noDocumentCookie` count fell from 1 to 0 when the sidebar's cookie write moved
into `packages/ui/src/lib/cookies.ts`, where the single documented suppression
is isolated; Cookie Store API support is incomplete in Firefox, so the direct
write is required for cross-browser persistence. The `useOptionalChain` and
`noUnusedImports` warnings went away when Q-06 deleted `splash-cursor.tsx`.

## Rollout rule

- A PR must never increase the count for any rule in this table. Counts may only
  stay the same or go down.
- A new strict rule is enabled with its current count recorded here first, then
  that count is driven to zero and held at zero. A rule at zero stays at zero.
- Updating a count means lowering it in a dedicated commit that records the new
  numbers. Raising a count is a regression, not a baseline update.
- To check a PR, run the measurement command above and compare the per-rule
  counts against the table. Any increase blocks the PR.
- All `lint` scripts use `biome ci --error-on-warnings`, so a warning or error is
  a hard failure in `pnpm lint`, in `pnpm check`, in the release workflow, and in
  the pre-commit hook. The zero baseline cannot silently regress.
