# Voice continuity and low-bandwidth widget

Askly voice calls run through Vapi. When a call ends, the widget asks the backend
to merge the provider's stored transcript into the conversation that was bound
when the call ticket was created. This page records what is carried over and
where the feature stops.

## What is carried over

- Only the caller's finalized transcript turns are added to the chat thread.
  Assistant turns stay in the live call screen and in the Vapi call record. They
  are not imported into the chat or treated as trusted assistant messages.
- A call ticket binds one contact session, one organization, one assistant, and
  one conversation. The first successful merge also binds the Vapi call ID to
  that ticket. A different call ID or conversation is rejected.
- A ticket expires two hours after it is issued. Expired tickets cannot be
  redeemed.
- Calls whose Vapi assistant configuration includes client-supplied behavior
  overrides are rejected. Metadata-only overrides are allowed for the ticket.
  If Vapi returns an inline assistant definition, it must match the saved
  assistant configuration for the configured behavior fields.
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
- The widget retries a pending or transiently unavailable merge for about two
  minutes, then offers a manual retry. A merge left mid-way resumes on the next
  request; it is not resumed by a background scheduler.
- Rate limits apply per session and per organization: 10 ticket requests per
  minute per session, 180 per minute per organization, 60 merge requests per
  minute per session, 600 per minute per organization, and 10 invalid call
  attempts per minute per session.
- A merge target must be an unresolved conversation owned by the same contact
  session. If no conversation was bound, a new conversation is created for the
  call instead of guessing from the latest conversation.
- Expired call tickets are deleted after one day. Merge records and their stored
  transcript chunks are deleted seven days after their last update.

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
