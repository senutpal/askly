# shadcn generation target

`components.json` configures shadcn-style generators. All three files in this
repo (`packages/ui`, `apps/web`, `apps/widget`) use the same aliases so a
generator run from any workspace writes to the same place.

## One resolution strategy

Every alias uses the `@workspace/ui/*` namespace. That namespace is declared in
each workspace `tsconfig.json` as `@workspace/ui/*` → `packages/ui/src/*`, and
the subpaths the aliases use are declared as exports in
`packages/ui/package.json`. No alias uses an app-local `@/` path.

| Alias        | Import specifier           | Filesystem target              |
| ------------ | -------------------------- | ------------------------------ |
| `components` | `@workspace/ui/components` | `packages/ui/src/components`   |
| `ui`         | `@workspace/ui/components` | `packages/ui/src/components`   |
| `hooks`      | `@workspace/ui/hooks`      | `packages/ui/src/hooks`        |
| `lib`        | `@workspace/ui/lib`        | `packages/ui/src/lib`          |
| `utils`      | `@workspace/ui/lib/utils`  | `packages/ui/src/lib/utils.ts` |

Because generators resolve aliases through tsconfig paths, running one from
`packages/ui`, `apps/web`, or `apps/widget` targets the same files in
`packages/ui/src`. Generated imports use the declared `@workspace/ui/...`
subpaths; existing runtime imports are unchanged.

## Generation target

The single generation target is `packages/ui/src`:

- primitives and composed components → `packages/ui/src/components`
- hooks → `packages/ui/src/hooks`
- helpers (including `cn`) → `packages/ui/src/lib`

App-local `components/`, `hooks/`, and `lib/` directories hold app-specific
code. They are not shadcn generation targets.

When a generator needs a new subpath, add it to `packages/ui/package.json`
`exports` in the same change that adds the files, so the tsconfig path and the
package export keep resolving to the same location.
