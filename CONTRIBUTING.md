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
- Contribute along a
  [community contribution path](#community-contribution-paths): a language
  pack, an eval golden set, or a knowledge/channel connector. Open starter
  issues link the exact files and acceptance criteria.
- Report security vulnerabilities privately; see [SECURITY.md](SECURITY.md).
  Never open a public issue for an unfixed vulnerability.

There are no contribution quotas, starter-label requirements, or invented
"first-timer" workflows. "Starter" below only means the scope and files are
written down; pick one up like any other issue, or propose your own.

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

## Community contribution paths

Three paths are deliberately sized for a first contribution. An open starter
issue links the exact files and acceptance criteria; the issue is the scope,
not a claim system, and closed issues are not advertised as starter work. Pick
an open issue like any other, or propose your own. If none fit, open an issue
before writing code.

All paths follow the same [hard rules](#hard-rules-for-every-change): no new
dependencies, no test files, no hand-written comments, and one small pull
request.

README and eval coverage focuses on English (`en`), Hindi (`hi`), and Bengali
(`bn`); the language-pack and golden-set sections below explain how to extend
it.

### Language packs

A language pack is end-to-end support for one locale: UI strings, help-center
copy, backend detection, and answer-language prompts. The supported codes live
in `packages/shared/src/types/common.types.ts` and
`packages/shared/src/config/languages.ts`.

1. Add the code to `SupportedLanguage` in
   `packages/shared/src/types/common.types.ts`, then add the entry in
   `SUPPORTED_LANGUAGES` (`packages/shared/src/config/languages.ts`) with
   `name`, `nativeName`, and `rtl` when the script is right-to-left.
2. Copy `apps/web/features/i18n/locales/en.json` to
   `apps/web/features/i18n/locales/<code>.json` and translate every value.
   Keep the key set identical; `UiMessages` is typed from `en.json`. Register
   the import in `apps/web/features/i18n/messages.ts`.
3. Add the help-center copy at
   `apps/web/features/help-center/config/locales/<code>.ts`. Implement every
   field of `HelpCenterCopy` (`copy.types.ts`) and register it in
   `apps/web/features/help-center/config/copy.ts`.
4. Teach the backend the language in
   `packages/backend/convex/lib/languageDetection.ts`: add the code to
   `SUPPORTED_LANGUAGE_CODES` and add its Unicode block to `SCRIPT_RANGES`.
   Add word lists or thresholds only when the block is shared with another
   supported language (for example Devanagari). A unique block needs none.
   Keep `SUPPORTED_LANGUAGE_CODES` and `SupportedLanguage` in sync.
5. Add `LANGUAGE_NAMES`, `DIRECTIVES`, and `NO_ANSWER_MESSAGES` entries in
   `packages/backend/convex/system/ai/languagePrompts.ts`. TypeScript flags
   missing entries once the union grows.
6. Add the code to `languages` in `evals/config.json` so a future golden set
   can use it.

The help center routes under `apps/web/app/help/[locale]/` and the widget
language picker read the shared list, so they pick up the new locale without
route changes. `packages/backend/convex/private/circularAssistant.ts` also
iterates `SUPPORTED_LANGUAGE_CODES` when it translates FAQs.

Verify with `pnpm check` and `pnpm check:evals`, then run `pnpm dev` and open
`/help/<code>`. Confirm `lang` and `dir` are correct, the switcher lists the
language, and an answer is requested in it.

### Eval golden sets

Golden sets are recorded questions with expected signals. They are not tests
and do not call a model, a network service, or a Convex deployment. Read
[docs/evals.md](docs/evals.md) before editing.

1. Add `evals/golden/<language>.json` using the shape in `docs/evals.md`:
   `version: 1`, `language`, and a `cases` array.
2. Give every case a globally unique `id`, a `question`, and an `expect` of
   `grounded` or `refusal`. A grounded case may set `minCitations`; a refusal
   case must not.
3. Keep the language in the `languages` array in `evals/config.json`. A new
   language needs a config entry first.
4. Add matching recorded answers to `evals/sample-run.json` so `pnpm eval`,
   which scores every golden set against that sample, still passes. Use
   `refused: true` or a configured refusal marker for refusals.
5. Run `pnpm check:evals` for the static format gate and `pnpm eval` for
   scoring. `pnpm eval --golden evals/golden/<language>.json --run <run-file>`
   scores one set against your own recorded run.

Aim for a small, high-signal set: a few grounded questions answerable from real
organization documents plus at least one out-of-scope refusal. Static checks
cannot judge whether a question is useful, so explain the domain in the pull
request.

Existing golden sets cover English (`en`), Hindi (`hi`), and Bengali (`bn`).

### Knowledge and channel connectors

There are two connector seams. They share one rule: a connector normalizes or
transports data; the common pipeline owns limits, idempotency, hashing,
revisions, RAG writes, and analytics.

**Knowledge ingest.** The `KnowledgeConnector` interface is in
`packages/backend/convex/lib/knowledgeIngest.ts`, with CSV and JSON examples in
`packages/backend/convex/lib/connectors/`. A connector implements `kind`,
`revisionSourceType`, and `normalize`, returning a
`NormalizedKnowledgeDocument`. Register it as an `authedAction` in
`packages/backend/convex/private/knowledgeConnectors.ts`; that action calls
`ingestKnowledgeDocument`, which enforces `MAX_FILE_BYTES`, the
per-organization upload rate limit, the file-count cap, content hashing,
document revisions, and the RAG upsert. Add new `kind` values to
`KnowledgeConnectorKind`.

To add a knowledge connector:

1. Implement `packages/backend/convex/lib/connectors/<kind>Connector.ts` using
   `csvConnector.ts` or `jsonConnector.ts` as the template.
2. Add the `kind` to `KnowledgeConnectorKind` in `knowledgeIngest.ts`.
3. Export an `ingest<Kind>` action in
   `packages/backend/convex/private/knowledgeConnectors.ts` with the existing
   `connectorArgs` and the same `ingestKnowledgeDocument` call.
4. Run `pnpm check`. Functions under `convex/public/` also require
   `pnpm generate:api-reference`; private actions do not.

**Channel adapters.** `packages/backend/convex/system/channelInbound.ts` is the
shared inbound pipeline: resolve the organization and its encrypted plugin
secret, find or create the contact session and conversation, claim the
idempotency key, generate a grounded answer, then emit webhooks and analytics.
`system/whatsapp.ts` and `system/instagram.ts` are complete examples.

To add a channel adapter:

1. Add the service to `pluginServiceValidator` in
   `packages/backend/convex/lib/validators.ts` and add a credentials validator
   (see `lib/whatsappValidators.ts` and `lib/instagramValidators.ts`).
2. Add an adapter under `packages/backend/convex/system/` that resolves the
   organization with `resolveChannelOrganization`, normalizes the provider
   payload, calls `processChannelInbound` with a stable idempotency key, and
   sends the returned `replyText` back through the provider API.
3. Add the inbound route in `packages/backend/convex/http.ts`, following the
   WhatsApp and Instagram routes: GET subscription verification (see
   `lib/metaWebhook.ts`) plus POST parsing and scheduling.
4. Store credentials through the encrypted plugin flow
   (`private/secrets.ts` → `system/secrets.ts` → `system/plugins.ts`), with a
   credentials validator in `system/secrets.ts`. Never put secrets in source or
   env files.
5. Run `pnpm check` and verify against a test workspace with real provider
   credentials. Document the webhook setup in `docs/webhooks.md` when the
   channel adds outbound events.

Starter issue: [add a Markdown knowledge connector behind the common ingest
interface](https://github.com/senutpal/askly/issues/191).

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
