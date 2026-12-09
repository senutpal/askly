# Setup & Configuration

Askly is a monorepo with three applications and one serverless backend. Each app
has its own environment file, and the backend is configured through Convex. This
page explains the setup flow. The canonical variable list follows in the
[environment reference](environment.md) section at the end of this page.

## Before you start

- Create a [Clerk](https://clerk.com) application and enable organizations.
- Create or select a [Convex](https://convex.dev) project.
- Decide which AI provider your organization will use. Provider credentials are
  stored per organization in the dashboard.
- Copy the relevant `.env.example` files instead of inventing new variables.

> [!WARNING] Secrets stay out of the repository
> Never commit `.env`, `.env.local`, or provider credentials. Use distinct keys
> for development and production, and keep `MASTER_KEY` backed up before rotating
> encrypted organization secrets.

## Environment files

| Application               | File               | Reference                                                                      |
| ------------------------- | ------------------ | ------------------------------------------------------------------------------ |
| `apps/web`                | `.env.local`       | [apps/web variables](environment.md#apps-web-env-local)                        |
| `apps/widget`             | `.env.local`       | [apps/widget variables](environment.md#apps-widget-env-local)                  |
| `apps/embed`              | `.env`             | [apps/embed variables](environment.md#apps-embed-env)                          |
| `packages/backend/convex` | Convex environment | [backend variables](environment.md#packages-backend-convex-convex-environment) |

The environment reference below is generated from the same Markdown file used by
the repository, so the tables and the `.env.example` files cannot drift apart
without a visible diff.

## Clerk authentication

1. Open [clerk.com](https://clerk.com) and create an application.
2. Enable **Organizations** in the Clerk sidebar. Askly uses Clerk organizations
   as the tenant boundary.
3. Add the local callback URLs to the allowed origins:
   - `http://localhost:3000`
   - `http://localhost:3001`
4. Copy the publishable key and secret key into the applicable environment files.
5. Add the production dashboard and widget domains to Clerk before deploying.

> [!NOTE] Organizations are required
> Without Clerk organizations, the dashboard cannot create an organization, and
> the widget cannot resolve the tenant for a conversation.

## Convex backend

### Automated setup

From the backend package, run the setup script:

```bash packages/backend
cd packages/backend
pnpm run setup
```

The script creates or links a Convex project and prepares the schema. Follow the
prompts in your terminal.

### Manual setup

1. Create a project at [convex.dev](https://convex.dev).
2. Copy the deployment URL into the web and widget environment files.
3. From `packages/backend`, run `npx convex dev` to sync functions and schema.
4. Set backend secrets with `convex env set` or in the Convex dashboard.
5. Deploy the backend before the frontends when promoting to production.

```bash packages/backend
cd packages/backend
npx convex dev
```

The backend uses `CLERK_JWT_ISSUER_DOMAIN` to validate Clerk tokens. Set it to the
issuer domain shown in the Clerk dashboard, not the full application URL.

## Embed loader

The embed loader is a small Vite application that injects the widget iframe into a
host page. It reads the hosted widget origin from `VITE_WIDGET_URL`.

```bash apps/embed/.env
VITE_WIDGET_URL=http://localhost:3001
```

In production, point `VITE_WIDGET_URL` at the deployed widget origin, for example
`https://widget.yourdomain.com`. Rebuild the embed loader after changing the
variable because Vite inlines it at build time.

## AI providers and voice

AI provider and Vapi credentials are configured per organization through
**Settings → Plugins**, not through application environment files. The backend
encrypts plugin secrets with `MASTER_KEY` using AES-256-GCM. The widget receives
only the public credentials it needs to start a voice call.

> [!IMPORTANT] Provider changes affect retrieval
> Askly stores separate vector namespaces per embedding provider. After switching
> providers, re-upload documents before expecting them to appear in search
> results.

## Validate the setup

```bash apps/terminal
pnpm check
pnpm build
```

Run the apps with `pnpm dev`, sign in, create an organization, upload a test
document, and send a message in the widget. If a required key is missing, the
dashboard's `/api/health` endpoint reports which variable is not configured.

## Environment reference

The section below is the single source of truth for environment variables. It is
rendered from `docs/environment.md`; update that file rather than copying tables
into other guides.
