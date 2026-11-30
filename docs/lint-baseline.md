# Lint baseline

This file records the current lint baseline so strict rules can be rolled out
incrementally without regressing the codebase.

## Measurement

- Tool: Biome 2.3.7 (`@biomejs/biome`), pinned in the root `devDependencies`.
- Measured: 2026-11-30, re-measured after the Q-05 a11y rollout.
- Command:

  ```sh
  pnpm exec biome ci --formatter-enabled=false --assist-enabled=false --reporter=json .
  ```

- Scope: 382 files scanned (0 changed).
- Result: **0 diagnostics total** — 0 warnings, 0 errors, 0 infos.

Counts are taken from `diagnostics[].category` in the JSON report; the report's
`summary` confirms `warnings: 0`, `errors: 0`, and `infos: 0`. The `--reporter=json`
output is experimental and may change between Biome releases, so re-measure with
the same version before treating a diff as real.

## Baseline by rule

| Rule                                         | Count | Severity | File |
| -------------------------------------------- | ----: | -------- | ---- |
| `lint/a11y/noSvgWithoutTitle`                |     0 | error    | —    |
| `lint/a11y/noStaticElementInteractions`      |     0 | error    | —    |
| `lint/a11y/useAriaPropsForRole`              |     0 | error    | —    |
| `lint/a11y/useFocusableInteractive`          |     0 | error    | —    |
| `lint/a11y/useKeyWithClickEvents`            |     0 | error    | —    |
| `lint/a11y/useSemanticElements`              |     0 | error    | —    |
| `lint/complexity/noForEach`                  |     0 | error    | —    |
| `lint/complexity/noUselessCatch`             |     0 | error    | —    |
| `lint/correctness/noUnusedVariables`         |     0 | error    | —    |
| `lint/correctness/useExhaustiveDependencies` |     0 | error    | —    |
| `lint/style/noNonNullAssertion`              |     0 | error    | —    |
| `lint/style/useConst`                        |     0 | error    | —    |
| `lint/style/useImportType`                   |     0 | error    | —    |
| `lint/suspicious/noArrayIndexKey`            |     0 | error    | —    |
| `lint/suspicious/noConsole`                  |     0 | error    | —    |
| `lint/suspicious/noDocumentCookie`           |     0 | warning  | —    |
| `lint/suspicious/noEmptyBlockStatements`     |     0 | error    | —    |
| `lint/suspicious/noExplicitAny`              |     0 | error    | —    |
| `lint/suspicious/useAwait`                   |     0 | error    | —    |
| **Total**                                    | **0** |          |      |

`noNonNullAssertion` is enabled globally at `error` and held at zero. Q-03
enabled the other ten rules in the table at `error` and measured each at zero;
they stay at zero. The `noArrayIndexKey` override for
`packages/ui/src/components/**/*.tsx` was removed, so the rule now applies to
UI components too. The `noDocumentCookie` count fell from 1 to 0 when the
sidebar's cookie write moved into `packages/ui/src/lib/cookies.ts`, where the
single documented suppression is isolated; Cookie Store API support is
incomplete in Firefox, so the direct write is required for cross-browser
persistence. The `useOptionalChain` and `noUnusedImports` warnings went away
when Q-06 deleted `splash-cursor.tsx`.

Q-04 enabled `noConsole` at `error` with `allow: ["error", "warn"]` and cleared
all six violations. Two debug logs were dropped from the embed demo page, one
`console.log` in the conversation view became `console.error` to match its
sibling error handlers, one `console.debug` was dropped from Convex file
ingestion, and the audit check's two `console.log` calls moved to
`process.stdout.write` so its CLI output is unchanged. The three extensionless
guard scripts, which Biome does not parse, were converted the same way. No
`console.log` or `console.debug` calls remain in tracked source files.

## A11y rollout

Q-05 removed the `packages/ui/src/components/**/*.tsx` override that disabled
`noSvgWithoutTitle`, `noStaticElementInteractions`, `useAriaPropsForRole`,
`useFocusableInteractive`, `useKeyWithClickEvents` and `useSemanticElements`.
All six rules are now enabled globally at `error` and measured at zero.

The decorative glow SVG in `animated-badge.tsx` was fixed with
`aria-hidden="true"` rather than suppressed. Every remaining exception is a
targeted `biome-ignore` with a reason on the exact element; the two existing
a11y suppressions (`widget-chat-screen.tsx`, `resource-item.tsx`) are unchanged.

| Rule                                    | Exceptions | Intent                                 |
| --------------------------------------- | ---------: | -------------------------------------- |
| `lint/a11y/noStaticElementInteractions` |          1 | mouse-only visual spotlight            |
| `lint/a11y/useAriaPropsForRole`         |          1 | non-focusable OTP separator            |
| `lint/a11y/useFocusableInteractive`     |          2 | current breadcrumb page, OTP separator |
| `lint/a11y/useKeyWithClickEvents`       |          1 | addon click focuses the sibling input  |
| `lint/a11y/useSemanticElements`         |         11 | shadcn `role`/tag composition          |
| `lint/a11y/noSvgWithoutTitle`           |          0 | fixed with `aria-hidden`               |
| **Total**                               |     **16** |                                        |

These counts are the number of documented per-file exceptions, not outstanding
diagnostics. `pnpm lint` remains at zero diagnostics; a new violation or an
unused suppression fails the build.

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
