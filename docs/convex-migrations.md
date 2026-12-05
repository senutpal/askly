# Convex migration strategy

Schema changes that add data to existing documents ship in two releases. This
keeps deploys reversible and avoids blocking writes while a backfill runs.

## 1. Add the field as optional

Add the new field with `v.optional(...)` in `packages/backend/convex/schema.ts`
and in the matching document validator in `convex/lib/validators.ts`. Start
writing the field from the mutation that owns the document.

## 2. Backfill in bounded batches

Add a batch mutation to `convex/system/migrations.ts`. Each invocation reads a
bounded page and returns `done` plus `continueCursor`. Pass the returned
cursor back until `done` is true:

```sh
npx convex run system/migrations:backfillUpdatedAt '{"table":"widgetSettings"}'
npx convex run system/migrations:backfillUpdatedAt '{"table":"plugins","cursor":"<continueCursor>"}'
```

Migrations are run by hand from the CLI or the dashboard. They are deliberately
not scheduled in `crons.ts`: a migration changes data once and must be observed
before it is repeated.

## 3. Resolve duplicate keys

Singleton documents are read through `uniqueDoc` in `convex/lib/uniqueDoc.ts`.
A duplicate key raises a typed `CONFLICT` error instead of Convex's untyped
`.unique()` error. After a duplicate is reported, run the matching dedupe
migration. Each keeps the oldest document and deletes the rest:

```sh
npx convex run system/migrations:dedupeWidgetSettings '{}'
npx convex run system/migrations:dedupePlugins '{}'
npx convex run system/migrations:dedupeAiSettings '{}'
npx convex run system/migrations:dedupeConversationStats '{}'
npx convex run system/migrations:dedupeRateLimits '{}'
```

## Contributor backfill for `unansweredQuestions`

`system/migrations.ts` also ships the bounded `unansweredQuestions` backfill;
run it in a loop until `done` is true:

```sh
npx convex run system/migrations:backfillUnansweredContributors '{}'
npx convex run system/migrations:backfillUnansweredContributors '{"cursor":"<continueCursor>"}'
```

For `conversations`, `messageRequests`, and `widgetChallenges`, inspect the
duplicates in the dashboard and resolve them manually. Those tables hold user
data, so the dedupe mutations do not delete them automatically.

## 4. Make the field required

Once every document has the field and no conflict errors are reported, change
the validators from `v.optional(...)` to a required validator in a separate
release. Leave the backfill mutation in place so a later deployment can be
verified against an older deployment.
