# Deployment guide

Askly has a Convex backend, a Next.js dashboard in `apps/web`, a Next.js widget in
`apps/widget`, and a Vite embed loader in `apps/embed`. Confirm project names,
domains, and environment settings in your own Vercel and Convex accounts: those
account settings are not established by this repository.

> [!IMPORTANT] Deploy the backend first
> Convex functions, schema, and environment values must exist before the
> frontends start. Deploying a frontend against an unprepared backend produces
> authentication and query errors that look like frontend bugs.

## Prepare

Use the Node version in `.nvmrc` and the pnpm version in `package.json`. Install
and verify the workspace:

```bash apps/terminal
pnpm install --frozen-lockfile
pnpm check
pnpm build
```

Builds need the public Convex URL and Clerk publishable key. See
[environment.md](environment.md) for the full list and
[SECURITY.md](../SECURITY.md) for secret handling. Set real keys in the
appropriate provider dashboard or secret store; do not commit them.

## Deploy the backend

Create or select a Convex project and configure its environment using the Convex
dashboard or CLI. In particular, set the Clerk issuer, Clerk secret, and
`MASTER_KEY` for that deployment as described in
[environment.md](environment.md). The `MASTER_KEY` must be retained across
releases so existing encrypted credentials remain readable.

From `packages/backend`, authenticate the Convex CLI and deploy:

```bash packages/backend
cd packages/backend
pnpm deploy
```

This deploys functions, updates the schema, and produces the production
deployment URL. Follow [convex-migrations.md](convex-migrations.md) for schema and
data changes. Deploy backward-compatible backend changes before frontend changes
that rely on them.

> [!WARNING] Copy the deployment URL
> After deployment, copy the production URL, for example
> `https://your-project.convex.cloud`, and use it as `NEXT_PUBLIC_CONVEX_URL` in
> the dashboard and widget projects.

## Deploy the dashboard

The dashboard is a Next.js application. Configure a Vercel project using the
repository's workspace and package build settings, or deploy from the CLI:

```bash apps/web
pnpm add -g vercel
cd apps/web
vercel --prod
```

Set the dashboard environment values in the Vercel project settings. The complete
list, including required and optional variables, is in
[environment.md](environment.md). Do not duplicate the list in deployment
automation; load it from your secret store.

Add the production dashboard domain to the allowed callback URLs in Clerk before
testing sign-in.

## Deploy the widget

The widget is a separate Next.js application. Deploy it as its own Vercel project
or from the CLI:

```bash apps/widget
cd apps/widget
vercel --prod
```

The widget needs the Convex URL and inherits organization and widget settings from
the backend. Once deployed, copy the widget origin and set `VITE_WIDGET_URL` in
the embed application before building it.

## Deploy the embed loader

The embed loader is a Vite application. It builds a static `widget.js` that host
pages load.

```bash apps/embed
cd apps/embed
pnpm build
```

You can deploy the build output to Vercel as a static project or upload it to a
CDN such as S3 or Cloudflare. Set `VITE_WIDGET_URL` to the deployed widget origin
first, because Vite inlines the value at build time.

The widget also serves a tracked copy at `apps/widget/public/widget.js`. When you
change the loader, regenerate and verify that asset before deploying the widget;
the embed build alone does not update the tracked copy automatically.

## Previews

Use a separate Convex deployment and Clerk development instance for previews.
Give preview builds their own public URLs and configure the corresponding Convex
and Clerk credentials separately. Point preview embed builds at the preview
widget, and use separate webhook endpoints and credentials. Verify the Vercel
Preview environment before sharing a preview; a preview pointing at the
production backend can modify production data.

## Continuous deployment

Connect the Git repository to Vercel to deploy on push. Keep the build command
consistent with the workspace:

| Setting         | Value                                      |
| --------------- | ------------------------------------------ |
| Framework       | Next.js                                    |
| Install command | `pnpm install --frozen-lockfile`           |
| Build command   | `pnpm build`                               |
| Root directory  | The app directory for the selected project |

Run the same checks locally that CI runs. See [CONTRIBUTING.md](../CONTRIBUTING.md)
for the full list. A frontend that builds locally can still fail in CI when the
lockfile or Node version differs.

## Verify and roll back

After deployment, check:

- The dashboard's `/api/health` response and configured variables.
- The widget loader at `/widget.js`.
- A real embedded conversation on a test page.
- Convex logs for function errors, rate limits, and provider failures.
- Any enabled inbound and outbound webhooks against their intended environment.

For a frontend regression, redeploy or promote a previously working Vercel build.
For a backend regression, deploy the earlier compatible Convex code. Rolling back
code does not undo database migrations; follow the migration runbook and your
verified backup and restore procedure. Keep old encryption keys available during
a `MASTER_KEY` rotation as described in [SECURITY.md](../SECURITY.md).

## Related guides

- [Setup](setup.md) for local configuration and environment files.
- [Architecture](architecture.md) for the production topology.
- [Troubleshooting](troubleshooting.md) for build and deployment failures.
- [Rollout kit](rollout-kit.md) for staff-facing launch preparation, including
  knowledge-base audits, grounding and rule cards, handoff staffing, embed QA,
  and CSAT review.
