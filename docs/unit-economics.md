# Unit economics (P5-24)

Per-answer tokens, cost, and latency, plus a zero-key seeded preview.

## Per-answer metrics

The support agent (`packages/backend/convex/system/ai/agents/supportAgent.ts`)
runs on `@convex-dev/agent`, which persists a `usage`
(`promptTokens`, `completionTokens`, `totalTokens`, `reasoningTokens`,
`cachedInputTokens`), `model`, `provider`, and `_creationTime` on every saved
message. P5-24 reads those back instead of adding parallel persistence.

`packages/backend/convex/private/answerMetrics.ts` exposes
`getAnswerMetrics({ days })` (`days` ∈ 7 / 30 / 90, org-scoped via `authedQuery`):

- `answers[]` — one entry per answer, newest first (capped), each with
  `usage`, `model`, `provider`, `latencyMs`, `costUsd`, `costPriced`,
  `createdAt`, `day`, `threadId`, `conversationId`, `messageId`.
- `totals` — range sums plus `averageTokensPerAnswer`, `averageLatencyMs`,
  `averageCostPerAnswerUsd`, `costPricedAnswers`.

An answer groups the assistant steps in one turn (tool-calling with
`stopWhen: stepCountIs(2)` produces intermediate tool-call/tool-result steps);
usage is summed across steps.

### Latency

`latencyMs` is `answerSavedAt − promptSavedAt` in ms (floored at 0), derived
from message `_creationTime`. It includes agent/context overhead and is an
approximation of model latency, not a provider-reported time-to-first/last-token
measurement.

### Cost

`costUsd` is estimated as `(billableInput/1e6)·inputPerMillion +`
`(cachedInput/1e6)·cachedRate + (output/1e6)·outputPerMillion`, where
`billableInput = max(0, promptTokens − cachedInputTokens)`. Rates come from the
static, zero-dependency `MODEL_PRICING` table in
`packages/backend/convex/lib/answerMetrics.ts`. Unknown/fictional models return
`costPriced: false` and `costUsd: 0`. Pricing values are estimates, not billing.

### Analytics UI

`apps/web/features/analytics` adds an `AnalyticsUnitEconomics` section backed by
`api.private.answerMetrics.getAnswerMetrics`, alongside the existing totals,
trend, intents, documents, and CSAT. `useQuery(api.private.analytics.getOverview)`
is unchanged.

### Schema status

No schema change is required for tokens + computed cost + approximate latency:
data already persisted by the agent component is read back. No edits to
`packages/backend/convex/schema.ts`, `packages/backend/convex/lib/validators.ts`,
or shared schema/validators.

**needs-schema (optional, not required for this feature):** durable,
provider-precise unit economics would need new optional fields on
`analyticsDaily` (e.g. `promptTokens`, `completionTokens`, `totalTokens`,
`latencyMsTotal`, `latencySamples`, `costUsdMicros`) populated by `recordTurn`,
or a new `answerMetrics` table. See the PR report; schema edits are left to the
orchestrator for serialization.

## `pnpm demo` — zero-key seeded preview

```bash
pnpm demo
```

Root `demo` script → `node scripts/demo.mjs`. No Clerk / Convex / AI provider
keys, no network, no production data. It clears the relevant env keys, renders a
self-contained static page from `scripts/demo/seed.mjs`, writes
`.demo/preview.html`, and serves it on `http://127.0.0.1:4173`
(`PORT`, `HOST`). `pnpm demo --no-serve` (or `--out`) writes the file and exits.

The preview shows seeded conversation analytics and per-answer
tokens / cost / latency using the same field names as `getAnswerMetrics`.
