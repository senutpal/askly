# Quick Start

Get Askly running locally. This guide uses the zero-key demo path where possible
and then points to the full Clerk and Convex setup.

## System requirements

| Tool    | Version | Notes                                                  |
| ------- | ------- | ------------------------------------------------------ |
| Node.js | 22.14.0 | Pinned in `.nvmrc`; `engines` requires `>=22.14.0`.    |
| pnpm    | 10.4.1  | Pinned as `packageManager`; `engines` requires `>=10`. |
| Git     | Latest  | Needed to clone the repository and manage branches.    |

For the full application you also need a Clerk application and a Convex
deployment. AI provider and Vapi credentials are stored per organization through
the dashboard, not in environment files.

## Installation

### 1. Clone the repository

```bash apps/terminal
git clone https://github.com/senutpal/askly.git
cd askly
```

### 2. Install dependencies

```bash apps/terminal
pnpm install
```

The first installation can take a moment while pnpm caches packages for the
workspace. Use `pnpm install --frozen-lockfile` when you want the exact lockfile
versions used by CI.

### 3. Try the zero-key preview

```bash apps/terminal
pnpm demo
```

The demo serves a seeded preview and writes `.demo/preview.html`. It does not
need Clerk, Convex, or AI provider keys, and it does not touch production data.

### 4. Initialize the backend

The Convex backend lives in `packages/backend`.

```bash apps/terminal
cd packages/backend
pnpm run setup
```

The setup script creates or connects a Convex project and prepares the schema.
If you prefer to configure Convex manually, create a project at
[convex.dev](https://convex.dev), copy the deployment URL into your environment
files, and run `npx convex dev` from `packages/backend`.

### 5. Configure environment variables

Create the environment files for the apps you intend to run. The complete,
canonical variable list is in [Setup & Configuration](setup.md), which renders the
[environment reference](environment.md). Do not copy variable lists into other
documents; link here instead.

At minimum, the dashboard needs Clerk keys and a Convex URL. The widget needs the
Convex URL. The embed loader needs the hosted widget URL when it is not running
against the local default.

### 6. Start the development servers

```bash apps/terminal
pnpm dev
```

Turborepo boots the workspace applications:

| Service       | Default URL             |
| ------------- | ----------------------- |
| Web dashboard | `http://localhost:3000` |
| Chat widget   | `http://localhost:3001` |
| Embed loader  | `http://localhost:3002` |

## Verify the installation

1. Open the dashboard at `http://localhost:3000`.
2. Complete the Clerk sign-in and organization onboarding flow.
3. Open the widget at `http://localhost:3001` with a valid organization ID.
4. Send a test message and confirm that the assistant answers from the seeded or
   uploaded knowledge base.
5. Open the dashboard conversations view and confirm that the interaction appears.

> [!TIP] Stuck?
> The [Troubleshooting](troubleshooting.md) guide covers missing environment
> variables, Clerk callback errors, widget loading issues, and build failures.

## Common commands

```bash apps/terminal
pnpm check
pnpm build
pnpm lint
pnpm typecheck
pnpm check:file-size --ref origin/main
```

`pnpm check` runs Biome, type checking, the comment guard, and the API reference
guard. See [CONTRIBUTING.md](../CONTRIBUTING.md) for the full verification policy.

## Next steps

| Goal                                                | Guide                                |
| --------------------------------------------------- | ------------------------------------ |
| Configure Clerk, Convex, and every environment file | [Setup](setup.md)                    |
| Understand the features                             | [Features](features.md)              |
| Put the widget on a site                            | [Widget Integration](integration.md) |
| Customize the widget                                | [Customization](customization.md)    |
| Deploy to production                                | [Deployment](deployment.md)          |
