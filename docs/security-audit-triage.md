# Security audit triage — remaining critical/high findings

Issue #62 (Phase 0) called out the remaining critical/high `pnpm audit` findings for
three packages: `basic-ftp`, `handlebars`, and `undici`. This document records how each
finding is classified (runtime vs build-only), the upstream fix version, and the
resolution applied or exception taken.

## Method

- `pnpm audit --json` (pnpm 10.4.1) — advisory IDs, severities, vulnerable and patched ranges.
- `pnpm why -r <pkg>` — dependency chains and reachability from production dependencies.
- Source check — confirmed `undici` is loaded at runtime by `@ai-sdk/provider-utils`
  (`nodeRequire("undici")` for `Agent` / `fetch`) and that `@turbo/gen` has no runtime
  imports in shipped application code.

Installed versions: `basic-ftp@5.0.5`, `handlebars@4.7.8`, `undici@5.29.0`.

Note: `pnpm audit` reports all three chains with `dev: false` because it does not
propagate pnpm workspace dev flags to transitive paths. The authoritative signals are
the declaring package's `package.json` placement (`@turbo/gen` is a `devDependency`) and
the absence of any runtime import, both checked above.

## Summary

| Package      | Installed | Critical / high advisories | Classification                   | Fixed in                   | Resolution                   |
| ------------ | --------- | -------------------------- | -------------------------------- | -------------------------- | ---------------------------- |
| `basic-ftp`  | 5.0.5     | 1 critical, 4 high         | Build-only (dev-tool transitive) | 5.2.0 → 6.2.1 (see below)  | Exception — build-only       |
| `handlebars` | 4.7.8     | 3 critical, 4 high         | Build-only (dev-tool transitive) | 4.7.10                     | Exception — build-only       |
| `undici`     | 5.29.0    | 5 high (0 critical)        | **Runtime**                      | 6.23.0 → 6.29.1 (all >= 6) | **Exception — no fixed 5.x** |

Only `undici` is reachable at runtime. No dependency was added and no version constraint
was changed in this task.

## basic-ftp — build-only

Chain: `packages/ui` → `@turbo/gen` (devDependency) → `proxy-agent` → `pac-proxy-agent`
→ `get-uri` → `basic-ftp@5.0.5`.

`@turbo/gen` is the Turborepo code generator, invoked only by `turbo gen` when scaffolding
a new app or package. It is not imported by `packages/ui/src/index.ts` or any shipped
module, so none of this chain is in a runtime bundle or server path.

Critical/high advisories on the installed 5.0.5:

| Advisory                                                                                                                | Severity | Vulnerable → patched  |
| ----------------------------------------------------------------------------------------------------------------------- | -------- | --------------------- |
| [GHSA-5rq4-664w-9x2c](https://github.com/advisories/GHSA-5rq4-664w-9x2c) (path traversal in `downloadToDir()`)          | critical | `<5.2.0` → `>=5.2.0`  |
| [GHSA-6v7q-wjvx-w8wg](https://github.com/advisories/GHSA-6v7q-wjvx-w8wg) (CRLF injection / FTP command execution)       | high     | `<=5.2.1` → `>=5.2.2` |
| [GHSA-rp42-5vxx-qpwr](https://github.com/advisories/GHSA-rp42-5vxx-qpwr) (`list()` unbounded memory DoS)                | high     | `<=5.2.2` → `>=5.3.0` |
| [GHSA-rpmf-866q-6p89](https://github.com/advisories/GHSA-rpmf-866q-6p89) (multiline response buffering DoS)             | high     | `<=5.3.0` → `>=5.3.1` |
| [GHSA-c475-qrg2-pj4r](https://github.com/advisories/GHSA-c475-qrg2-pj4r) (quadratic-time ReDoS in `list()` Unix parser) | high     | `<=6.2.0` → `>=6.2.1` |

Two further moderate advisories are fixed in `>=6.2.3` / `>=6.2.4`.

**Decision — documented exception.** The full fix requires `basic-ftp >= 6.2.4`, but the
installed version is pinned by `@turbo/gen` → `get-uri@6`. Upgrading would need an upstream
`@turbo/gen` release or a lockfile override for code that never executes at runtime; that
is not justified here. Optional future cleanup: remove `@turbo/gen` if code generators are
not used (dependency removal needs owner approval).

## handlebars — build-only

Chain: `packages/ui` → `@turbo/gen` (devDependency) → `node-plop` → `handlebars@4.7.8`.

`node-plop`/Handlebars render scaffolding templates for `turbo gen`. As with `basic-ftp`,
this is a developer-only code-generation tool with no presence in shipped application or
server code.

Critical/high advisories on the installed 4.7.8:

| Advisory                                                                                                               | Severity | Vulnerable → patched           |
| ---------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------ |
| [GHSA-2w6w-674q-4c4q](https://github.com/advisories/GHSA-2w6w-674q-4c4q) (AST type confusion)                          | critical | `>=4.0.0 <=4.7.8` → `>=4.7.9`  |
| [GHSA-8r5x-fm3f-whwj](https://github.com/advisories/GHSA-8r5x-fm3f-whwj) (AST type confusion bypass of CVE-2026-33937) | critical | `>=4.0.0 <=4.7.9` → `>=4.7.10` |
| [GHSA-p8wg-vrv2-v86f](https://github.com/advisories/GHSA-p8wg-vrv2-v86f) (own-property check bypass)                   | critical | `>=3.0.0 <=4.7.9` → `>=4.7.10` |
| [GHSA-3mfm-83xf-c92r](https://github.com/advisories/GHSA-3mfm-83xf-c92r) (`@partial-block` type confusion)             | high     | `>=4.0.0 <=4.7.8` → `>=4.7.9`  |
| [GHSA-xhpv-hc6g-r9c6](https://github.com/advisories/GHSA-xhpv-hc6g-r9c6) (dynamic partial object injection)            | high     | `>=4.0.0 <=4.7.8` → `>=4.7.9`  |
| [GHSA-9cx6-37pm-9jff](https://github.com/advisories/GHSA-9cx6-37pm-9jff) (malformed-decorator DoS)                     | high     | `>=4.0.0 <=4.7.8` → `>=4.7.9`  |
| [GHSA-xjpj-3mr7-gcpf](https://github.com/advisories/GHSA-xjpj-3mr7-gcpf) (CLI precompiler injection)                   | high     | `>=4.0.0 <=4.7.8` → `>=4.7.9`  |

Three moderate advisories and one low advisory are also fixed by `>=4.7.9` / `>=4.7.10`.

**Decision — documented exception.** `handlebars@4.7.10` would clear every advisory, but
`pnpm audit fix` can only reach it via a lockfile override of the `node-plop` transitive
dependency, and there is no runtime exposure to protect. Not applied; same optional
`@turbo/gen` cleanup as above applies.

## undici — runtime, exception documented

Chains (all production dependencies):

- `packages/backend` → `@ai-sdk/anthropic` / `@ai-sdk/openai` / `@convex-dev/agent`
  → `@ai-sdk/provider-utils@3.0.46` → `undici@5.29.0`
- `apps/web` and `apps/widget` → `@workspace/backend` and `@convex-dev/agent`
  → `@ai-sdk/provider-utils@3.0.46` → `undici@5.29.0`

`@ai-sdk/provider-utils` calls `nodeRequire("undici")` to obtain `Agent` and `fetch` for
AI-provider HTTP traffic, so this is genuinely runtime code, not a build tool.

High advisories on the installed 5.29.0:

| Advisory                                                                                                                                     | Severity | Vulnerable → patched           |
| -------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------ |
| [GHSA-vrm6-8vpv-qv8q](https://github.com/advisories/GHSA-vrm6-8vpv-qv8q) (WebSocket permessage-deflate unbounded memory)                     | high     | `<6.24.0` → `>=6.24.0`         |
| [GHSA-v9p9-hfj2-hcw8](https://github.com/advisories/GHSA-v9p9-hfj2-hcw8) (invalid `server_max_window_bits` unhandled exception)              | high     | `<6.24.0` → `>=6.24.0`         |
| [GHSA-vxpw-j846-p89q](https://github.com/advisories/GHSA-vxpw-j846-p89q) (WebSocket fragment-count bypass DoS)                               | high     | `<6.27.0` → `>=6.27.0`         |
| [GHSA-2m5v-pch6-74hx](https://github.com/advisories/GHSA-2m5v-pch6-74hx) (TLS certificate validation bypass via dropped Agent `tls` options) | high     | `>=4.0.0 <6.29.1` → `>=6.29.1` |
| [GHSA-qrxm-fqhp-jwvm](https://github.com/advisories/GHSA-qrxm-fqhp-jwvm) (TLS 1.2 certificate-changing renegotiation DoS)                    | high     | `>=4.2.1 <6.29.1` → `>=6.29.1` |

Eight moderate and three low advisories complete the set; all are likewise fixed only on
the 6.x line.

**Decision — documented exception; no safe non-breaking upgrade exists within the current
constraints.**

- `@ai-sdk/provider-utils@3.0.46` declares a direct dependency on `undici: ^5.29.0`, so the
  resolution is locked to the 5.x line.
- Every advisory's patched range is `>=6.x` (6.23.0 through 6.29.1). There is no patched
  5.x release on npm; vendor backports such as `5.29.0-aikido.6` are third-party forks and
  are not used here.
- Forcing undici 6/7/8 via `pnpm.overrides` would be a major-version override of a
  transitive **runtime** dependency. `@ai-sdk/provider-utils` consumes undici's `Agent`
  and `fetch`, whose options and semantics changed across majors (the dropped-TLS-options
  advisory is itself an example). That is not a safe, non-breaking upgrade and could
  regress provider HTTP behavior, so it is deliberately not applied.
- Remediation path: upgrade `@ai-sdk/anthropic`, `@ai-sdk/openai`, and
  `@convex-dev/agent` to releases whose `@ai-sdk/provider-utils` depends on patched
  undici (`>=6.29.1`), then re-run `pnpm audit`. This is an SDK major/minor upgrade and
  needs owner approval; it is tracked outside this task.

## Verification / reproduction

```sh
pnpm install --frozen-lockfile
pnpm audit --json
pnpm why -r basic-ftp
pnpm why -r handlebars
pnpm why -r undici
```

This task changes documentation only; `pnpm lint` and `pnpm typecheck` were run to confirm
no regressions. `pnpm lint` exits 0 with four pre-existing Biome warnings in `packages/ui`
components (unrelated to this change and out of scope). `pnpm typecheck` passes all six
tasks.
