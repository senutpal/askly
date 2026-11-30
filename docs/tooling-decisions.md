# Tooling decisions (Phase Q)

This record settles two deferred tooling questions from Q-13. Both decisions are
recorded explicitly so later work does not reopen them without new evidence.
Neither decision changes a config file.

## Oxlint: do not adopt

Oxlint is a credible, fast linter. As of 2026 the Oxc project reports 870+
built-in rules (ESLint core, TypeScript, React, Import, jsx-a11y and more),
50-100x throughput vs ESLint in its own benchmarks, first-class ESLint config
migration, multi-file analysis, and type-aware linting through TypeScript-backed
backends (`tsgolint` using the Go port of TypeScript 7, and `tsrs` using a Rust
port). See the [Oxlint guide](https://oxc.rs/docs/guide/usage/linter.html).

Reasons for this repository:

1. **New dependency** - `oxlint` is not in the lockfile. Adding a dependency
   requires owner approval, which has not been given for Phase Q.
2. **No gap to fill** - Biome 2.3.7 already handles lint, format, and import
   sorting through one config (`biome.json`) and one command (`pnpm lint`).
   There is no ESLint config to migrate and no identified class of bug that
   Biome misses. Running a second linter would duplicate rule configuration and
   CI failure surface without a concrete benefit.
3. **Gate stability** - Phase Q is establishing static gates. Adding a new
   linter mid-freeze would widen those gates and add a second source of
   intermittent failures.
4. **Type-aware rules** - Oxlint's main differentiator would need an extra
   TypeScript-backed backend and configuration; no current gate requires it.

**Decision:** do not adopt oxlint in Phase Q. No dependency or config changes.
Revisit only with owner approval and a specific requirement Biome cannot cover;
if revisiting, treat it as a replacement/migration decision rather than adding
a second overlapping linter.

## `noUncheckedIndexedAccess`: keep enabled

This is a **TypeScript compiler option, not a Biome lint rule**. It belongs in
a `tsconfig`, so `biome.json` would be the wrong place to enable it. When on,
index signatures and array accesses read as `T | undefined` instead of `T`,
forcing callers to handle missing entries. See the
[TypeScript reference](https://www.typescriptlang.org/tsconfig/noUncheckedIndexedAccess.html).

Current state: the flag is already `true` in
`packages/typescript-config/base.json` (since the initial commit) and is
inherited by the web, widget, embed, shared, and ui projects. The Convex
project has its own standalone `packages/backend/convex/tsconfig.json` that
does not extend the shared base, so it does not inherit the flag.

### Measurement

On 2026-11-30 with TypeScript 5.9.3, each typecheck project was run twice with
the CLI overriding the flag (`--noUncheckedIndexedAccess false` and `true`,
`--pretty false`); lines matching `error TS` were counted.

| Project          | Config                 | Flag off | Flag on |
| ---------------- | ---------------------- | -------- | ------- |
| apps/embed       | `tsconfig.json`        | 0        | 0       |
| apps/web         | `tsconfig.json`        | 0        | 0       |
| apps/widget      | `tsconfig.json`        | 0        | 0       |
| packages/backend | `convex/tsconfig.json` | 0        | 0       |
| packages/shared  | `tsconfig.json`        | 0        | 0       |
| packages/ui      | `tsconfig.json`        | 0        | 0       |
| **Total**        |                        | **0**    | **0**   |

**Errors introduced by enabling the flag: 0** (baseline with the flag off: 0).
The flag is already on for five projects; the Convex project was measured with
the flag overridden on and is also clean, but its config is intentionally left
untouched here.

The override was sanity-checked against a probe file outside the repo:
assigning `values[0]` to `string` and an unknown key of a `Record` to `number`
produced two `TS2322` errors with the flag on and none with it off, confirming
the override is effective rather than silently ignored.

**Decision:** keep the flag enabled where it is already set. Zero introduced
errors means no migration cost, while the flag prevents unchecked indexing
assumptions. No `tsconfig` was changed in Q-13; aligning the standalone Convex
config is a separate follow-up if desired.
