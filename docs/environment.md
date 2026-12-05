# Environment variables

This file is the single canonical reference for Askly's environment variables. Each
app and package keeps a short `.env.example` pointing back here. Never commit a real
`.env` or `.env.local` file.

Validation lives in `packages/shared/src/config/env.ts`. The web and widget apps call
`validateEnv` from `instrumentation.ts` when the server starts (Node.js runtime only).
Validation is deliberately not run at module import or from `next.config.mjs`, so the
check itself does not require environment variables to be present at build time.

## apps/web — `.env.local`

| Variable                            | Required | Purpose                                        |
| ----------------------------------- | -------- | ---------------------------------------------- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | yes      | Clerk browser key.                             |
| `CLERK_SECRET_KEY`                  | yes      | Clerk server key; never expose to the browser. |
| `NEXT_PUBLIC_CONVEX_URL`            | yes      | Convex deployment URL.                         |
| `CONVEX_DEPLOYMENT`                 | no       | Deployment selector for `convex dev`.          |
| `CONVEX_DEPLOY_KEY`                 | no       | Deploy key for CI/production; keep secret.     |
| `NEXT_PUBLIC_APP_URL`               | no       | Public app origin; defaults to the hosted app. |
| `NEXT_PUBLIC_WIDGET_URL`            | no       | Public widget origin used in install snippets. |

## apps/widget — `.env.local`

| Variable                 | Required | Purpose                |
| ------------------------ | -------- | ---------------------- |
| `NEXT_PUBLIC_CONVEX_URL` | yes      | Convex deployment URL. |

Vapi keys are **not** environment variables. The widget receives only the public key
from a Convex action, and the private key never leaves the backend.

## apps/embed — `.env`

| Variable          | Required | Purpose                                                 |
| ----------------- | -------- | ------------------------------------------------------- |
| `VITE_WIDGET_URL` | no       | Hosted widget URL; defaults to `http://localhost:3001`. |

## packages/backend/convex — Convex environment

Set these with `convex env set` or in the Convex dashboard.

| Variable                       | Required | Purpose                                                |
| ------------------------------ | -------- | ------------------------------------------------------ |
| `CLERK_JWT_ISSUER_DOMAIN`      | yes      | Clerk JWT issuer domain used by `auth.config.ts`.      |
| `CLERK_SECRET_KEY`             | yes      | Used to validate Clerk organizations.                  |
| `MASTER_KEY`                   | yes      | At least 32 characters; encrypts organization secrets. |
| `GOOGLE_GENERATIVE_AI_API_KEY` | no       | Gemini key used by the AI SDK.                         |
| `CONVEX_DEPLOY_KEY`            | no       | Deploy key for CI/production; keep secret.             |

`MASTER_KEY` accepts a single secret or a versioned `v<number>:<secret>` value.
To rotate, set it to a comma-separated list with the new active key first, such
as `v2:<new-secret>,v1:<previous-secret>`; an unversioned legacy value is
represented as `v0:<previous-secret>`. New secrets are encrypted with the active
key and tagged with its version, while older ciphertext is decrypted with any
configured key, so stored credentials stay readable across a rotation. Remove a
retired key only after every stored secret has been re-encrypted.

## Self-host / residency / retention

| Variable                                                                         | Required | Purpose                                                                    |
| -------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------- |
| `ASKLY_DATA_REGION`                                                              | no       | Pins the data region label for a self-hosted deployment.                   |
| `NEXT_PUBLIC_ASKLY_DATA_REGION`                                                  | no       | Browser-visible region label.                                              |
| `DATA_REGION`                                                                    | no       | Alias for `ASKLY_DATA_REGION`.                                             |
| `ASKLY_RETENTION_CONVERSATIONS_DAYS`                                             | no       | Delete conversations (and messages) older than this many days. 0 disables. |
| `ASKLY_RETENTION_ANALYTICS_DAYS`                                                 | no       | Delete analytics older than this many days. 0 disables.                    |
| `ASKLY_RETENTION_MESSAGES_DAYS`                                                  | no       | Reserved for message-only retention windows.                               |

Visitor erasure deletes matching unanswered-question rows and scrubs their
copies from weekly FAQ digests. Analytics retention
(`ASKLY_RETENTION_ANALYTICS_DAYS`) still bounds digests whose source rows aged
out without an erasure.

AI provider and Vapi credentials are stored encrypted per organization through
Settings → Plugins, not in `.env` files.

## Removed names

These names appeared in older examples and are intentionally gone:

- `VAPI_PRIVATE_KEY`, `NEXT_PUBLIC_VAPI_PUBLIC_KEY`, `VAPI_API_KEY` — Vapi credentials
  are managed in Settings → Plugins → Vapi. A private key must never appear in a
  widget env example or a `NEXT_PUBLIC_*` variable.
- `GOOGLE_API_KEY` — use `GOOGLE_GENERATIVE_AI_API_KEY`.
