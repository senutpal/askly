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
  treated as unavailable, never as a match. The widget does not start a call
  without a configured public key and assistant id.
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
