# Deployment guide

Askly has a Convex backend, a Next.js dashboard in `apps/web`, a Next.js widget
in `apps/widget`, and a Vite embed loader in `apps/embed`. Confirm the project
names, domains, and environment settings in your own Vercel and Convex accounts:
those account settings are not established by this repository.

## Prepare

Use the Node version in `.nvmrc` and the pnpm version in `package.json`.
Install and verify the workspace:

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm build
```

Builds need the public Convex URL and Clerk publishable key. See
[environment.md](environment.md) for the full list and
[SECURITY.md](../SECURITY.md) for secret handling. Set real keys in the
appropriate provider dashboard or secret store; do not commit them.

## Deploy the backend

Create or select a Convex project and configure its environment using the
Convex dashboard or CLI. In particular, set the Clerk issuer, Clerk secret,
and `MASTER_KEY` for that deployment as described in [environment.md](environment.md).
The `MASTER_KEY` must be retained across releases so existing encrypted
credentials remain readable.

From `packages/backend`, authenticate the Convex CLI and deploy:

```sh
pnpm deploy
```

Follow [convex-migrations.md](convex-migrations.md) for schema and data
changes. Deploy backward-compatible backend changes before frontend changes
that rely on them.

## Deploy the frontends

Configure Vercel projects for the dashboard and widget using the repository's
workspace and package build settings. Set their environment values per project
and environment. The dashboard needs the Clerk publishable and secret keys
and `NEXT_PUBLIC_CONVEX_URL`; the widget needs `NEXT_PUBLIC_CONVEX_URL`.
Public variables are included in the frontend build, so rebuild after changing
them. See [environment.md](environment.md) for optional values.

The embed loader is built from `apps/embed`; `VITE_WIDGET_URL` selects the
widget origin at build time. The widget serves the tracked
`apps/widget/public/widget.js`. When changing the loader, regenerate and verify
that asset before deploying the widget. The embed build alone does not update
the tracked copy automatically.

## Previews

Use a separate Convex deployment and Clerk development instance for previews.
Give preview builds their own public URLs and configure the corresponding
Convex and Clerk credentials separately. Point preview embed builds at the
preview widget, and use separate webhook endpoints and credentials. Verify the
Vercel Preview environment before sharing a preview; a preview pointing at the
production backend can modify production data.

## Verify and roll back

After deployment, check the dashboard's `/api/health`, the widget loader at
`/widget.js`, a real embedded conversation, and Convex logs. Check any enabled
inbound and outbound webhooks against their intended environment.

For a frontend regression, redeploy or promote a previously working Vercel
build. For a backend regression, deploy the earlier compatible Convex code.
Rolling back code does not undo database migrations; follow the migration
runbook and your verified backup and restore procedure. Keep old encryption
keys available during a `MASTER_KEY` rotation as described in
[SECURITY.md](../SECURITY.md).

For staff-facing launch preparation (knowledge-base audit, grounding and rule
cards, handoff staffing, embed QA, and CSAT review), see the
[rollout kit](rollout-kit.md).
