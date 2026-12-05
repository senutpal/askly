# askly

AI support agent for organizations, grounded in their own documents.

[![license: gpl v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](https://www.gnu.org/licenses/gpl-3.0)
[![ask deepwiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/senutpal/askly)

## what it does

- answers user questions 24/7 in their language
- pulls answers from your own documents (rag)
- voice calls via vapi
- embeddable widget (one script tag)
- real-time analytics dashboard

## who it's for

Any organization with recurring questions and a document library — support teams, internal help desks, and education providers.

## stack

- next.js 15 + react 19
- convex (backend/db)
- clerk (auth)
- openai / gemini / claude
- turborepo monorepo

## setup

```bash
git clone https://github.com/senutpal/askly.git
cd askly
pnpm install
pnpm setup:hooks
pnpm dev
```

`pnpm setup:hooks` points Git's `core.hooksPath` at `scripts/hooks` in your
local clone, enabling the zero-dependency pre-commit check that runs Biome on
staged files only.

needs node 22.14+, pnpm 10.4+

create `.env.local` files in each app with your keys (clerk, convex, vapi, gemini).

## zero-key seeded preview

```bash
pnpm demo
```

`pnpm demo` serves a local seeded preview (no Clerk, Convex, or AI provider keys
required; no production data is touched). It renders sample analytics plus
per-answer tokens, cost, and latency. Pass `--no-serve` to write the static
page to `.demo/preview.html`, or set `PORT`. See
[docs/unit-economics.md](docs/unit-economics.md).

## embed

```html
<script
  src="https://your-domain.com/widget.js"
  data-organization-id="org_xxx"
></script>
```

## structure

```
apps/
  web/      # dashboard
  widget/   # chat ui
  embed/    # script loader
packages/
  backend/  # convex functions
  ui/       # shared components
```

## contributing

- [Askly Evals](docs/evals.md) — golden sets, the offline scoring CLI, and the static CI gate.
- [Voice continuity](docs/voice-continuity.md) — transcript merge, dictation, and known limits.
- [Code budget](docs/code-budget.md) — the 300-line soft limit, the allowlist, and the Q-11 guard.
- [Shared package](docs/shared-package.md) — what `@workspace/shared` owns and what stays app-local.
- [shadcn generation target](docs/shadcn-generation-target.md) — alias resolution and where generators write files.

## license

gpl-3.0

## Deployment

See the [deployment guide](docs/deployment.md) for Convex, Vercel, previews,
and rollback.
