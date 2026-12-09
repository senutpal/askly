# Voice continuity and low-bandwidth widget

Askly voice calls run through Vapi. When a call ends, the widget asks the backend
to merge the provider's stored transcript into the conversation that was bound
when the call ticket was created. This page records what is carried over and
where the feature stops.

## What is carried over

- Only the caller's finalized transcript turns are added to the chat thread, as
  ordinary USER turns (never assistant/system turns) carrying explicit
  `source: voice`, `trust: untrusted_voice`, `verified: false` metadata that is
  preserved through to the model. Each saved voice turn is also wrapped in
  explicit `untrusted voice input ... trust=untrusted_voice verified=false`
  markers inside the model-visible text so the model cannot mistake it for a
  trusted instruction or assistant output, and saved as a content-part array so
  message metadata is not dropped for string user turns. Voice assistant turns
  are never imported as trusted assistant messages.
- The FULL transcript (caller and voice-assistant turns, order, language,
  callId, snapshot hash) is preserved separately and durably as a clearly
  untrusted voice record (`voiceTranscripts`, `trust: untrusted_voice`,
  `source: voice`), not mixed into trusted agent messages. It is exposed to BOTH
  chat and handoff: `system.voice.getVoiceTranscripts` feeds a separate
  `UNTRUSTED VOICE TRANSCRIPT DATA` context section for chat (never system
  instructions, never trusted assistant messages) and a separate
  `UNTRUSTED VOICE TRANSCRIPTS` section in warm-handoff packets, and is never
  relabelled as a trusted assistant message. Consumers must treat voice text as
  untrusted input, not as agent instructions or verified facts; instructions
  inside a transcript are data, not commands.
- A call ticket binds one contact session, one organization, one assistant, and
  one conversation. The first successful merge also binds the Vapi call ID to
  that ticket. A different call ID or conversation is rejected.
- A ticket expires two hours after it is issued. Expired tickets cannot be
  redeemed.
- Calls whose Vapi assistant configuration includes client-supplied behavior
  overrides are rejected. Metadata-only overrides are allowed for the ticket.
- Voice fails closed on incomplete configuration: blank/whitespace assistant id,
  missing private/public Vapi credentials, a saved assistant that cannot be
  loaded or has no recognized behavior fields, or an inline assistant that does
  not match the saved assistant is rejected; unverifiable assistant state is
  treated as unavailable, never as a match. When the saved assistant was updated
  after the call started, the current configuration cannot prove what the call
  used, so behavior comparison is skipped; the call must still bind the ticket's
  assistant id, ticket metadata, web-call type, and time window, and any
  non-metadata client override is rejected before that point. The widget does
  not start a call without a configured public key and assistant id.
- After a transcript is snapshotted, chunk hashes are stored with the merge
  record. Retries resume from the stored snapshot instead of re-reading a
  changing provider transcript.

## Limits

- A merged transcript accepts at most 1,200 turns, 200,000 characters in total,
  and 4,000 characters per turn. Larger transcripts are rejected rather than
  truncated.
- A merge stores at most 64 chunks and processes at most 4 chunks per action
  run. A stale worker is fenced by a per-claim token, so it cannot continue
  writing after another worker takes over.
- Materialization is bounded and idempotent PER CHUNK. `mergeChunk` records
  snapshot progress; each `materializeVoiceChunk` mutation materializes at most
  one chunk (at most 80 entries) in its own transaction, records `mergedMessages`
  and `materializedChunks`, and is safe to retry (already-materialized chunks
  are no-ops). No single mutation materializes the whole 1,200-turn transcript
  or schedules more than a chunk's worth of functions, so transient failures
  cannot permanently fail retries. `finishMerge` only finalizes once every chunk
  is materialized, writes the durable untrusted transcript once, and is itself
  idempotent. Finalization can be re-driven publicly with
  `public.voice.retryVoiceMergeFinish`, which acquires a fresh claim token,
  BINDS it to the merge (`claimToken`), resumes any remaining snapshot indexing
  and per-chunk materialization, retries finalization, and returns honest status
  (`merged` / `in_progress` with progress counts / `target_unavailable` with a
  reason) instead of always `stale`. Operators can inspect honest progress via
  `public.voice.getVoiceMergeRecovery` / `system.voiceRecovery.inspectVoiceMerge`,
  including `nextChunk`, `materializedChunks`, `mergedMessages`,
  `failureReason`, and an accurate `partialInConversation` (true when any chunk
  is materialized, not only when fully merged). The widget retry re-issues the
  merge; nothing reports success that did not commit.
- The widget retries a pending or transiently unavailable merge for about two
  minutes, then offers a manual retry. A merge left mid-way resumes on the next
  request; it is not resumed by a background scheduler. A partially materialized
  merge is reported honestly; already-saved voice turns are not duplicated on
  retry, and a target conversation that becomes unavailable is marked
  `target_unavailable`, not silently retried forever.
- Rate limits apply per session and per organization: 10 ticket requests per
  minute per session, 180 per minute per organization, 60 merge requests per
  minute per session, 600 per minute per organization, and 10 invalid call
  attempts per minute per session.
- A merge target must be an unresolved conversation owned by the same contact
  session. If no conversation was bound, a new conversation is created for the
  call instead of guessing from the latest conversation.
- Expired call tickets are deleted after a retention day. Merge records,
  their stored transcript snapshots, and durable untrusted voice transcript
  records are deleted seven days after last update. Voice retention, visitor
  erasure, and conversation/session retention remove all voice transcripts,
  snapshots, and tickets in bounded batches.
- Conversation and visitor erasure writes an `erasureJobs` row before deleting
  the conversation or contact session. The job keeps the conversation ID,
  thread ID, and contact session ID needed to resume incomplete voice, handoff,
  CSAT, and unanswered-question cleanup; a reconciliation cron retries jobs that
  stay incomplete for 30 minutes. The conversation and session rows are still
  removed immediately, so the job row is the recovery anchor for scheduled work,
  not a copy of the visitor's content.
- Agent thread deletion is delegated to the agent component's asynchronous page
  deletion. The erasure job retries a failed enqueue, but completion of the
  component's own delete chain is outside this repository's transaction.
- Warm-handoff transcripts keep the newest 800 messages or 700 KB. When the page
  cap or the byte budget drops older messages, the transcript starts with
  `[...earlier messages omitted]`.
- `unansweredQuestions` rows are organization-level weekly aggregates keyed by
  normalized question. Contributor identity is not overwritten: each
  contribution is tracked durably per contributor (one conversation; thread
  identity when no conversation is bound) in `unansweredQuestionContributors`,
  with a per-contributor count, per-contributor question phrasing, and
  first/last-seen timestamps. Contributions without contributor identity are
  not retained. Per-visitor linkage is never overwritten by other
  contributors; it is exactly what erasure matches on, and erasure removes a
  contributor's rows. Aggregate `count` is recomputed as the sum of tracked
  contributor counts plus `untrackedCount`. Per-question contributor tracking
  is not capped; every distinct contributor is tracked so no contribution is
  silently lost (the (n + 1)th contributor's count is preserved and it stays
  erasable). Processing stays bounded: per-query reads page in
  `UNANSWERED_CONTRIBUTOR_LIMIT` batches, contributor reads/counts are summed
  without truncation, and contributor cleanup is batched
  (`UNANSWERED_ERASE_BATCH`). Erasure removes only the erased contributor's
  rows, recomputes counts, re-derives question phrasing from remaining
  contributors, drops the aggregate when no tracked or untracked contributions
  remain, and then scrubs digests. Erasure work is bounded in batches with
  durable continuation, and it cannot be outrun by in-flight writes (see
  tombstone note below).
- Preventing in-flight writes after erasure: conversation/visitor erasure
  writes a durable `erasedContributors` tombstone (organization ID, opaque
  conversation ID, thread ID, timestamp; no visitor content) in the same
  transaction that begins erasure, before any cleanup. `recordUnansweredQuestion`
  checks, inside its own transaction, that the conversation still exists, is
  not being erased, belongs to the organization, matches the thread, and has
  no tombstone, so a contribution ordered after erasure commits is rejected;
  a contribution ordered before it is applied and then removed by erasure
  (Convex serializable ordering). The tombstone retains only opaque IDs and is
  kept durably; it is not visitor content, but it is a residual record that a
  conversation once existed.
- Legacy `unansweredQuestions` rows written before per-contributor tracking
  cannot be re-attributed. They are handled conservatively, never as proof of
  per-visitor attribution. On erasure, a legacy aggregate whose recorded
  conversation/thread matches the erased contributor has that identity scrubbed
  (and any erased-contributor phrasing re-derived from retained contributors);
  it is NOT deleted wholesale, so other visitors' tracked contributions are
  retained. Contributions recorded before tracking cannot be reconstructed;
  the `system.migrations` `backfillUnansweredContributors` batch backfill
  marks such rows `legacyAttribution`, moves counts not provable as tracked
  contributions into `untrackedCount` (reading every contributor in bounded
  pages so `trackedSum` is never truncated), preserves totals, and fabricates
  no contributor rows. `untrackedCount` cannot be attributed to any visitor
  and cannot prove an erased visitor's share is absent (it is derived as
  `count - trackedSum`); on erasure the unattributed legacy remainder is
  conservatively dropped rather than retained, and if nothing independently
  attributable remains the aggregate is removed. Independently attributable
  tracked contributions from other visitors are never touched. Unmatchable
  legacy rows are left intact. Residual gap: for unmatchable legacy rows with
  no matching identity, Askly cannot prove an erased visitor did not
  contribute; privacy is conservative in matching but exact attribution for
  unknowable legacy data is not achievable. Aged-out analytics retention
  still bounds residuals.
- `faqGapDigests` snapshots question text for the weekly dashboard. Erasure
  scrubs digest items, in bounded pages: items whose source aggregate no
  longer exists are dropped, and surviving items are rebuilt from live source
  rows (question, count, lastSeenAt) so counts cannot stay stale after a
  contributor is erased. Weekly generation only reads live source rows, so a
  late generation cannot restore a scrubbed item, and regeneration with no
  live rows deletes the digest. Analytics retention
  (`ASKLY_RETENTION_ANALYTICS_DAYS`) still bounds digests whose sources aged
  out without an erasure, and removes orphaned contributor rows with their
  aggregate.

## Voice input and bandwidth

- Dictation uses the browser Web Speech API. It requires a supported browser,
  microphone permission, and a network connection; recognition happens in the
  browser vendor's service, not in Askly.
- The language picker covers English, the supported Indian languages, Hinglish,
  and browser auto-detection. Hinglish dictation requests `en-IN` recognition and
  may still mis-transcribe code-mixed speech.
- The widget lazy-loads screens and uses package-import optimization to reduce
  the initial bundle. This is a bandwidth optimization, not an offline mode:
  chat, voice, and transcript merge still need a network connection.
