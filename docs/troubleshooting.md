# Troubleshooting

Diagnose and resolve common issues during installation, configuration, and
deployment. Start with the terminal or browser console error, then use the section
that matches the failing stage.

## Installation issues

### `pnpm: command not found`

The system cannot locate the package manager.

```bash apps/terminal
npm install -g pnpm
```

Confirm the version with `pnpm --version`. The repository pins pnpm 10.4.1 and
requires at least version 10.

### Node version mismatch

The workspace requires Node.js 22.14.0 or newer. If `pnpm install` or `pnpm build`
reports an engine error, switch versions:

```bash apps/terminal
nvm install 22.14.0
nvm use 22.14.0
```

Then remove `node_modules` and reinstall with the frozen lockfile:

```bash apps/terminal
rm -rf node_modules
pnpm install --frozen-lockfile
```

## Environment configuration

### Missing Convex URL

The frontend cannot reach the backend. Confirm that `NEXT_PUBLIC_CONVEX_URL` is
present in the environment file for the app you are running and that it points at
the deployment you expect.

> [!NOTE] Restart after editing environment files
> Next.js reads public variables at build or server start. Restart the development
> server after changing `.env.local`.

### Clerk authentication failed

Authentication errors usually come from mismatched keys or missing callback URLs.

- Verify the publishable and secret keys match the same Clerk application.
- Check that the running ports are listed in Clerk's allowed origins.
- Confirm organizations are enabled in Clerk.
- Clear cookies for the local domain and sign in again.

### Widget cannot resolve the organization

The organization ID in the embed snippet must belong to the deployment the widget
connects to. Copy it again from **Configurations → Integrations** in the dashboard
and confirm the widget uses the same Convex deployment.

## Widget behavior

### Widget does not appear

- Check the browser console for failed script loads or CSP errors.
- Confirm the embed script URL is reachable and returns JavaScript.
- Verify `data-organization-id` is present and correct.
- Confirm the loader is allowed by the host page's Content Security Policy.
- Clear the browser cache and reload.

### Messages are not sending

- Confirm the Convex backend is running and reachable.
- Check that the contact session was created successfully.
- Inspect the network tab for 401, 403, 404, or 500 responses.
- Review Convex logs for rate limiting or provider errors.
- Confirm the organization still has an active widget configuration.

### Voice button is missing

Voice requires a Vapi assistant ID in the organization's plugin settings. The
button hides automatically when no assistant ID is configured. Check
**Settings → Plugins → Vapi**, confirm the assistant exists in Vapi, and reload
the widget.

## Build and deploy

### TypeScript errors

Run the type checker before pushing:

```bash apps/terminal
pnpm typecheck
pnpm build
```

Fix the first error in the output before rerunning; later errors are often
cascades from the same type mismatch.

### Vercel build fails

- Check that all required environment variables exist for the target environment.
- Confirm the build command is `pnpm build`.
- Confirm the root directory matches the app being deployed.
- Use the Node version from `.nvmrc`.
- Read the first failing log line, not only the final "build failed" message.

### Backend deployment fails

- Authenticate the Convex CLI and confirm the selected project.
- Confirm backend environment values are set for the production deployment.
- Check that `MASTER_KEY` is at least 32 characters and is not rotated without a
  transition plan.
- Deploy backward-compatible schema changes before frontends that require them.

## API and rate limits

| Error          | Meaning                                                                  |
| -------------- | ------------------------------------------------------------------------ |
| `UNAUTHORIZED` | Invalid or expired contact session or challenge token.                   |
| `FORBIDDEN`    | The contact session does not own the conversation or organization.       |
| `NOT_FOUND`    | The conversation, document, organization, or settings were not found.    |
| `BAD_REQUEST`  | Invalid input, a resolved conversation, or an oversized message.         |
| `RATE_LIMITED` | A session or organization limit was reached. Retry after `retryAfterMs`. |

Rate limits apply per contact session and per organization. Provider throttling can
return a different error; check Convex logs and the provider dashboard.

## Still stuck?

- Search the [GitHub issue tracker](https://github.com/senutpal/askly/issues).
- Open a new issue with reproduction steps, expected behavior, actual behavior, and
  your environment.
- Check the [Setup](setup.md), [Widget Integration](integration.md), and
  [Deployment](deployment.md) guides for the relevant configuration.

> [!TIP] Reset dependencies
> For inexplicable dependency errors, delete `node_modules` and run
> `pnpm install --frozen-lockfile` again. If the lockfile itself is corrupted,
> restore it from version control instead of editing it by hand.
