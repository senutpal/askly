# Staff rollout kit

Use this kit when enabling Askly for an organization. It is an enablement and
launch checklist for staff, not a developer setup guide: start with
[deployment.md](deployment.md) for infrastructure and [environment.md](environment.md)
for configuration.

Askly answers from the organization's published knowledge base, FAQs, and
configured rule cards, cites its sources, and says when it does not know. The
widget's **How Askly answers** panel (the shield button in the chat header and
in the footer) states these same limits to visitors. Staff should give the same
account of the assistant in every conversation.

## Pre-launch checklist

### 1. Audit the knowledge base

- [ ] Inventory every published document, FAQ, and rule card that Askly may use.
- [ ] Remove or refresh stale answers, broken links, and conflicting guidance.
- [ ] Confirm each answer worth citing has a traceable published source.
- [ ] Confirm the knowledge base contains no private account data, credentials,
      or customer-specific records.
- [ ] Name an owner and a review cadence for keeping the knowledge base current.

### 2. Configure grounding and rule cards

- [ ] Review rule cards for accuracy, version/review status, and effective dates.
- [ ] Turn on strict grounded mode where answers must come from verified
      sources; leave it off only with an explicit owner decision.
- [ ] Confirm the dashboard's AI settings and grounding settings match the
      intended launch posture before inviting visitors.
- [ ] Record which topics are deliberately out of scope for this organization.

### 3. Staff the human handoff

- [ ] Assign operators and shift coverage for the support inbox.
- [ ] Agree on a response-time target and who owns unanswered escalations.
- [ ] Verify operators can see the carried-over conversation, so visitors do
      not repeat themselves after a handoff.
- [ ] Brief operators on the topics Askly must refuse: private account data,
      and binding legal, medical, or financial decisions.
- [ ] Confirm the fallback path when no operator is available (for example,
      the configured contact or call option).

### 4. QA the embedded widget

Run these checks on a preview deployment pointed at a non-production backend:

- [ ] Embed the widget on a representative page; check desktop and mobile sizes.
- [ ] Ask a covered question: the answer includes source citations.
- [ ] Ask an out-of-scope question: Askly refuses honestly and offers human
      handoff rather than inventing an answer.
- [ ] Trigger a handoff: the operator receives the conversation history.
- [ ] Open **How Askly answers** from the chat header shield and from the
      footer shield; confirm the can/can't, handoff, and privacy sections read
      accurately for this organization.
- [ ] Confirm the privacy controls (export and delete) are reachable from that
      panel after starting a conversation.
- [ ] Check keyboard use: focus stays in the widget, Escape closes it, and all
      buttons have accessible names.
- [ ] Confirm no API keys or other secrets are exposed in the browser bundle.

### 5. Monitor and review

- [ ] Check the dashboard health endpoint and Convex logs after launch.
- [ ] Watch answer ratings and handoff feedback; review them on a fixed cadence.
- [ ] Track refusal and escalation volume as a signal of knowledge-base gaps.
- [ ] Agree in advance on the trigger for pausing the rollout or rolling back.

## Staff enablement talking points

Use plain, consistent language:

- "Askly is our AI support assistant. It answers from our published documents,
  FAQs, and rule cards, and it shows the sources it used."
- "It can help with routine policy, process, how-to, and deadline questions that
  are covered in those documents."
- "It cannot see private account data that isn't in the documents, and it won't
  make binding legal, medical, or financial decisions."
- "If it isn't sure, it says so and offers a handoff to a person. The person
  sees the conversation, so you don't have to start over."
- "You can export or delete your chat data from the privacy controls in the
  widget."

Operational reminders:

- A refusal is the intended, safe behavior for an out-of-scope question; treat
  it as a handoff or knowledge-base signal, not a failure to hide.
- Escalate sensitive or high-stakes questions to a person immediately, even
  when Askly provides an answer.
- Do not paste secrets, private customer data, or unverified guidance into the
  widget or the knowledge base.

## Verification steps

Before launch, run the same static gate as CI:

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm build
pnpm check:comments
pnpm check:api-reference
pnpm check:file-size --ref origin/main
pnpm check:secrets
```

Then complete the manual embed QA above on a preview deployment. Confirm the
trust panel matches the configured launch posture: if strict grounded mode is
on, the out-of-scope question must produce a refusal with a handoff offer.

## Pause and rollback

If answers are ungrounded, sources are missing, or handoffs are unstaffed, pause
the rollout: disable the embed or take the widget offline for the affected
organization. Follow [deployment.md](deployment.md) to promote a known-good
build or restore a compatible backend, then work through the failed checklist
items before re-enabling.
