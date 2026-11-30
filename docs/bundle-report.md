# Bundle report

Static bundle analysis for Askly. This is a point-in-time snapshot plus a
per-route budget, not a dependency on `@next/bundle-analyzer`. Regenerate the
numbers with the commands below; `pnpm report:bundle` parses a saved build log
and prints the route table with budget status.

## How to regenerate

```sh
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_Y2xlcmsuZXhhbXBsZS5jbGVyay5hY2NvdW50cy5kZXYk \
CLERK_SECRET_KEY=sk_test_placeholder \
NEXT_PUBLIC_CONVEX_URL=https://example.convex.cloud \
pnpm build --force > build.log 2>&1

pnpm report:bundle build.log
```

`report:bundle` reads a path argument or stdin, extracts every `Route (app)`
table emitted by Next.js 15 for `web` and `widget`, and exits non-zero if any
route exceeds its budget. `NEAR` means at least 90% of budget and is a warning.

Snapshot: `pnpm build --force` on `origin/main` at `9052287`, Next.js 15.5.29,
three of three Turbo tasks successful, 29 routes parsed. Build `Size` and
`First Load JS` columns are gzip-compressed as reported by Next.js; chunk
`du` figures below are uncompressed bytes on disk.

## Per-route budget

| Tier       | Routes                                                                                                      | First Load JS budget |
| ---------- | ----------------------------------------------------------------------------------------------------------- | -------------------: |
| Baseline   | `shared by all` (both apps)                                                                                 |               120 kB |
| Light      | `/_not-found` (both), web `/api/health`, `/robots.txt`, `/sitemap.xml`, `/conversations`, `/plugins/gemini` |               150 kB |
| Auth shell | web `/org-selection/[[...org-selection]]`                                                                   |               200 kB |
| Settings   | web `/plugins/ai`                                                                                           |               350 kB |
| Content    | web `/docs/*`                                                                                               |               400 kB |
| Product    | web `/customization`, `/integrations`, `/plugins/vapi`                                                      |               400 kB |
| Data-heavy | web `/conversations/[conversationId]`, `/files`                                                             |               450 kB |
| Entry      | web `/`                                                                                                     |               550 kB |
| Widget     | widget `/`                                                                                                  |               450 kB |

The baseline is shared by every route, so a regression there multiplies across
the whole app. Budgets are ceilings for new work: a route at or above 90% is
flagged `NEAR` and should not grow without an explicit budget change.

## Route sizes — web

| Route                                 | Size    | First Load JS | Budget | Status |
| ------------------------------------- | ------- | ------------- | ------ | ------ |
| shared by all                         | -       | 103 kB        | 120 kB | ok     |
| `/`                                   | 8.19 kB | 505 kB        | 550 kB | NEAR   |
| `/_not-found`                         | 147 B   | 104 kB        | 150 kB | ok     |
| `/api/health`                         | 147 B   | 104 kB        | 150 kB | ok     |
| `/conversations`                      | 492 B   | 109 kB        | 150 kB | ok     |
| `/conversations/[conversationId]`     | 194 B   | 435 kB        | 450 kB | NEAR   |
| `/customization`                      | 5.83 kB | 330 kB        | 400 kB | ok     |
| `/docs`                               | 5.29 kB | 284 kB        | 400 kB | ok     |
| `/docs/api-reference`                 | 6.22 kB | 394 kB        | 400 kB | NEAR   |
| `/docs/architecture`                  | 7.43 kB | 395 kB        | 400 kB | NEAR   |
| `/docs/contributing`                  | 7.04 kB | 394 kB        | 400 kB | NEAR   |
| `/docs/customization`                 | 4.88 kB | 395 kB        | 400 kB | NEAR   |
| `/docs/deployment`                    | 6.71 kB | 394 kB        | 400 kB | NEAR   |
| `/docs/features`                      | 3.57 kB | 394 kB        | 400 kB | NEAR   |
| `/docs/integration`                   | 7.76 kB | 395 kB        | 400 kB | NEAR   |
| `/docs/introduction`                  | 3.56 kB | 394 kB        | 400 kB | NEAR   |
| `/docs/quick-start`                   | 7.27 kB | 395 kB        | 400 kB | NEAR   |
| `/docs/setup`                         | 7.04 kB | 394 kB        | 400 kB | NEAR   |
| `/docs/troubleshooting`               | 5.91 kB | 393 kB        | 400 kB | NEAR   |
| `/docs/usage-guide`                   | 4 kB    | 394 kB        | 400 kB | NEAR   |
| `/files`                              | 9.51 kB | 410 kB        | 450 kB | NEAR   |
| `/integrations`                       | 157 B   | 371 kB        | 400 kB | NEAR   |
| `/org-selection/[[...org-selection]]` | 2.81 kB | 142 kB        | 200 kB | ok     |
| `/plugins/ai`                         | 5.83 kB | 300 kB        | 350 kB | ok     |
| `/plugins/gemini`                     | 147 B   | 104 kB        | 150 kB | ok     |
| `/plugins/vapi`                       | 158 B   | 371 kB        | 400 kB | NEAR   |
| `/robots.txt`                         | 147 B   | 104 kB        | 150 kB | ok     |
| `/sitemap.xml`                        | 147 B   | 104 kB        | 150 kB | ok     |

Middleware: 268 kB raw (`.next/server/middleware.js`), not a UI route. Embed
script: `dist/widget.iife.js` 4.94 kB raw / 1.96 kB gzip.

## Route sizes — widget

| Route         | Size   | First Load JS | Budget | Status |
| ------------- | ------ | ------------- | ------ | ------ |
| shared by all | -      | 103 kB        | 120 kB | ok     |
| `/`           | 155 kB | 556 kB        | 450 kB | OVER   |
| `/_not-found` | 122 B  | 103 kB        | 150 kB | ok     |

The widget entry is the single `OVER` route: 556 kB against a 450 kB budget.
It ships more route-specific JavaScript than any web route, and it is a
third-party script loaded on customer sites, so it is the highest-risk surface.

## Largest client chunks

From `find … -printf '%s %p\n' | sort -rn` on `.next/static/chunks`. Attribution
comes from grepping each chunk for library markers.

### Web

| Bytes   | Chunk                           | Dominant markers                                                                   |
| ------- | ------------------------------- | ---------------------------------------------------------------------------------- |
| 498,126 | `8167-30d660bedf1fbc35.js`      | `sonner` x126, `vaul` x101, `cmdk` x22                                             |
| 293,895 | `9650-8bd1ab9356d62f45.js`      | `react-markdown`, `micromark`, `MotionConfig`, `createMotionComponent`, `dicebear` |
| 219,031 | `framework-9df67fa0ed412f44.js` | React framework runtime (shared)                                                   |
| 174,563 | `4880-eafae718f60d548b.js`      | shared-by-all runtime                                                              |
| 173,025 | `ea10d204-be23cb53b6fc53e1.js`  | shared-by-all runtime                                                              |
| 129,369 | `main-6b6f4042fc9d228d.js`      | Next client runtime                                                                |
| 112,594 | `polyfills-42372ed130431b0a.js` | polyfills                                                                          |
| 106,896 | `6216-e9a900ee8378fa90.js`      | `@clerk/nextjs` bridge                                                             |
| 86,718  | `4594-6ece88e108652ddd.js`      | `zod` (316 markers)                                                                |
| 81,366  | `8300-c3f20bd52e1c0b24.js`      | Convex / Clerk bridge                                                              |

Total web chunks: 2.8 MB uncompressed; CSS: 224 KB.

### Widget

| Bytes   | Chunk                           | Dominant markers                                                       |
| ------- | ------------------------------- | ---------------------------------------------------------------------- |
| 788,631 | `890-c4d0e43091727ef8.js`       | `sonner`, `vaul`, `cmdk`, `react-markdown`, `MotionConfig`, `dicebear` |
| 278,079 | `247-55f328f80240337b.js`       | `zod` (370 markers), Convex                                            |
| 240,679 | `bf1c6c6a-fb6fa6e157d2214b.js`  | widget page runtime                                                    |
| 219,030 | `framework-a66928f02b695a91.js` | React framework runtime (shared)                                       |
| 174,634 | `880-1e52e26e70c3ef01.js`       | shared-by-all runtime                                                  |
| 173,024 | `ea10d204-7ff8780d79733287.js`  | shared-by-all runtime                                                  |
| 128,803 | `main-551b3a8660c1908f.js`      | Next client runtime                                                    |
| 112,594 | `polyfills-42372ed130431b0a.js` | polyfills                                                              |

Total widget chunks: 2.4 MB uncompressed; CSS: 144 KB.

## Flagged offenders

**Widget route `OVER` budget.** 556 kB First Load JS against 450 kB. The
789 kB chunk `890` bundles `sonner`, `vaul`, `cmdk`, `react-markdown` and the
motion runtime into the widget's initial load. This is the one hard failure in
the current budget and should be the first target for code splitting.

**UI barrel.** `packages/ui/src/index.ts` re-exports `components/index`, which
re-exports both `primitives/index` (~40 components) and `composed/index`
(~25 components). Root `@workspace/ui` imports pull `sonner`, `vaul`, `cmdk`,
`react-markdown` and the motion-backed components into web chunk `8167` and
`9650`, and into the 789 kB widget chunk. `experimental.optimizePackageImports`
is enabled for `@workspace/ui`, `motion`, `lucide-react` and `date-fns`, which
softens but does not remove the cost.

**Motion.** `animated-badge.tsx`, `status-badge.tsx` and `social-button.tsx`
import `motion/react`. They are exported from `composed/index`, so a root
barrel import can reach the motion runtime (`MotionConfig`,
`createMotionComponent` appear in both web chunk `9650` and widget chunk
`890`). The runtime is roughly a third of a megabyte before gzip.

**Other heavy modules.** `sonner` + `vaul` + `cmdk` dominate web chunk `8167`
(498 kB) and the widget chunk. `react-markdown` with `remark-gfm` and
`micromark` dominate chunk `9650` and are loaded by every docs page, which is
why read-only docs routes sit at 393–395 kB against a 400 kB budget.
`@clerk/nextjs` and `zod` account for 107 kB and 87 kB respectively.

## Recommendations

1. Split the widget entry: lazy-load the heavy composed UI so `/` drops below
   450 kB. Track the 789 kB chunk `890` as the primary target.
2. Import UI components from subpaths such as `@workspace/ui/components/button`
   instead of the root barrel, so unused primitives and composed components
   stay out of the module graph.
3. Move `AnimatedBadge`, `StatusBadge` and `SocialButton` behind a lazy client
   boundary (`next/dynamic` or an island), or replace their small transitions
   with CSS so `motion` leaves the initial chunk entirely.
4. Lazy-load the AI message/markdown renderer so static docs pages stop paying
   for `react-markdown` + `remark-gfm` at first load.
5. Keep the baseline under 120 kB; it is inherited by all 29 routes. Watch it
   first when reviewing dependency additions.
6. Run `pnpm report:bundle` after each production build. Treat `OVER` as a
   release blocker and `NEAR` as a review signal.

## Caveats

Next.js build sizes are gzip-compressed estimates from the bundler, not field
data; recent Next.js versions have changed and reduced this reporting because
it can be misleading. Chunk sizes here are raw file sizes, not transfer sizes.
Use them as directional signals and confirm with production field data or a
real analyzer (`ANALYZE=true`) before making large refactors.
