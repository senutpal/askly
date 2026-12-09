# Askly

[![CI](https://github.com/senutpal/askly/actions/workflows/ci.yml/badge.svg)](https://github.com/senutpal/askly/actions/workflows/ci.yml)
[![license: gpl v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](https://www.gnu.org/licenses/gpl-3.0)
[![ask deepwiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/senutpal/askly)

Languages: **English** · [हिन्दी](README.hi.md) · [বাংলা](README.bn.md)

Askly is an AI support agent for organizations, grounded in their own documents.

It answers recurring questions in the languages people actually use, cites the
documents behind every answer, and declines when the documents do not support a
response. Run it as a hosted widget, on a voice call, or embedded in any website
with one script tag.

## What it looks like

![Askly support agent](apps/web/public/og/og-hero.jpg)

![Askly analytics dashboard](apps/web/public/dashboard.png)

## Try the zero-key seeded preview

No Clerk, Convex, or AI provider keys are needed, and no production data is
touched:

```bash
pnpm demo
```

This serves a self-contained page at `http://127.0.0.1:4173` with seeded
conversation analytics and per-answer tokens, estimated cost, and latency.
`PORT` and `HOST` override the address. To write the static page without
starting a server:

```bash
pnpm demo --no-serve
```

The HTML is written to `.demo/preview.html`. See
[unit economics](docs/unit-economics.md) for what the numbers mean.

## Key features

- **Document-grounded answers with citations** — a RAG pipeline retrieves from
  your own uploads, crawls, and connectors, and the answer links back to the
  sources it used.
- **Strict grounded refusal** — when retrieval has no supporting material, the
  agent refuses instead of inventing an answer.
- **Multilingual pipeline** — question understanding, retrieval, and response
  generation follow the conversation's language across the supported locales.
- **Voice continuity** — Vapi-powered phone and widget calls keep context
  across turns; private voice keys stay on the backend.
- **Rule cards** — versioned, organization-specific rules shape how the agent
  answers, with history you can inspect.
- **Proactive triggers** — configure messages that appear when visitor context
  matches a rule, from the widget customization settings.
- **Outbound webhooks** — send conversation events to your own endpoints with
  per-endpoint secrets and event selection.
- **Unit economics** — per-answer tokens, estimated cost, and latency in the
  analytics dashboard.
- **RBAC and self-hosting** — Clerk organizations scope tenants, Convex
  functions enforce roles, and data-region and retention settings support
  self-hosted deployments.

## Who it's for

Any organization with recurring questions and a document library — support
teams, internal help desks, and education providers.

## Stack

- Next.js 15 and React 19 for the dashboard and chat UI
- Convex for the backend, database, vector search, and realtime updates
- Clerk for authentication and organization scoping
- AI SDK providers: Google Gemini, OpenAI, and Anthropic
- Vapi for voice, Turborepo and pnpm for the monorepo

## Prerequisites

- Node.js `22.14.0` or newer (`.nvmrc` pins `22.14.0`; `engines` requires
  `>=22.14.0`).
- pnpm `10.4.1` or newer (pinned as `packageManager` in `package.json`);
  `corepack enable` is enough to get the pinned version.

## Quick start

```bash
git clone https://github.com/senutpal/askly.git
cd askly
pnpm install
pnpm setup:hooks
pnpm dev
```

`pnpm setup:hooks` points Git's `core.hooksPath` at `scripts/hooks` for a
zero-dependency pre-commit Biome check on staged files only. `pnpm dev` starts
the dashboard on `:3000`, the widget on `:3001`, and the embed loader on
`:3002`. The full app needs Clerk and Convex credentials; the seeded preview
above does not.

Verify a change with the canonical local gate:

```bash
pnpm check
```

That runs lint, typecheck, comment, and API-reference checks. There are no
tests by policy; [TESTING.md](TESTING.md) explains what runs instead.

## Environment setup

Start from [`.env.example`](.env.example) and
[`packages/backend/convex/.env.example`](packages/backend/convex/.env.example).
[`docs/environment.md`](docs/environment.md) is the canonical variable
reference. Only publishable values go into `NEXT_PUBLIC_*` variables; server
secrets and per-organization AI/Vapi credentials stay backend-side and are
stored encrypted. Never commit a real `.env` or `.env.local` file.

## Workspace map

```
askly/
├── apps/
│   ├── web/                    # dashboard, public site, in-app docs, /api/health
│   ├── widget/                 # iframe chat UI and Vapi voice calls
│   └── embed/                  # Vite loader that builds the embeddable widget.js
├── packages/
│   ├── backend/                # Convex schema, functions, RAG, AI, HTTP webhooks
│   ├── ui/                     # shared shadcn-style React components
│   ├── shared/                 # types, constants, env config, post-message protocol
│   └── typescript-config/      # shared TypeScript config bases
├── evals/                      # golden sets and sample runs for the scoring CLI
├── scripts/                    # demo, static checks, hooks, eval CLI, generators
├── docs/                       # environment, deployment, evals, policies, references
├── ARCHITECTURE.md             # workspace map and data flow
├── CONTRIBUTING.md             # contribution workflow and hard rules
├── SECURITY.md                 # vulnerability reporting and key handling
└── TESTING.md                  # no-tests policy and static checks
```

Every app and package also has its own short README.

## Embed the widget

Add one script tag to any host page:

```html
<script
  src="https://your-domain.com/widget.js"
  data-organization-id="org_xxx"
></script>
```

The loader creates the launcher and iframe, then posts page context to the
widget. Optional `data-position` controls where the launcher appears.

## Go deeper

- [Architecture](ARCHITECTURE.md) — workspaces, runtime components, and data flow.
- [Deployment guide](docs/deployment.md) — Convex, frontends, previews, and rollback.
- [Evals](docs/evals.md) — golden sets, the offline scoring CLI, and the CI gate.
- [Contributing](CONTRIBUTING.md) — setup, hard rules, commits, and branches.
- [Security](SECURITY.md) — reporting vulnerabilities and rotating secrets.
- [Voice continuity](docs/voice-continuity.md) — transcript merge, dictation, and known limits.
- [DeepWiki](https://deepwiki.com/senutpal/askly) — browse an indexed map of the codebase.
- [OSS strategy](docs/oss-strategy.md) — GPL-3.0 licensing, self-hosting versus hosted boundaries, and contributor terms.

## License

Askly is free software released under the
[GNU General Public License v3.0](LICENSE).
