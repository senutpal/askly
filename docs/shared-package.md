# Shared package

`@workspace/shared` (`packages/shared`) is the single source for values that more
than one workspace must use identically. Each area is exposed through an explicit
subpath; import from the subpath rather than reaching into `src/`.

## Ownership

| Subpath                          | Owns                                                                        | Consumers            |
| -------------------------------- | --------------------------------------------------------------------------- | -------------------- |
| `@workspace/shared/post-message` | Versioned message protocol: version, message types, create/validate helpers | Embed loader, widget |
| `@workspace/shared/config`       | Env schemas, positioning, languages, themes, canonical public URLs          | Web, widget, embed   |
| `@workspace/shared/constants`    | Cross-app routes, storage keys, and limits                                  | Available to any app |
| `@workspace/shared/types`        | Cross-app message, user, and API types                                      | Available to any app |
| `@workspace/shared/utils`        | Pure formatting and validation helpers                                      | Available to any app |

Env variable names and per-app requirements are documented in
[environment.md](environment.md); the schemas themselves live in
`packages/shared/src/config/env.ts`. Only add a schema there when a second
workspace needs the same validation.

## What stays outside

- Feature- and app-local constants and config (for example widget screen names,
  integration snippets, landing content) stay in their owning app.
- Convex schema types and backend domain values stay in `packages/backend`.
- Runtime checks in `instrumentation.ts` and providers wire the shared schemas
  into an app; they are not a second definition of those schemas.
- `apps/widget/public/widget.js` is the shipped loader built from
  `apps/embed/embed.ts` by Vite. It contains a compiled copy of the protocol, so
  regenerate it from the embed source instead of editing it by hand.

## Adding shared code

Place the value in the matching `src/` directory, export it from that directory's
`index.ts`, and import it through its subpath. If only one workspace uses a
value, keep it in that workspace. Never copy the message protocol or env
validation into an app or package.
