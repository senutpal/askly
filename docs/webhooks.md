# Outbound webhooks

Askly can POST signed event payloads to endpoints you configure per organization.
Use them to pipe conversation activity into Slack, Zapier, your own services, or a
data warehouse. No extra package is required on the Askly side; receivers verify
an HMAC signature with their language's standard crypto library.

## Configuration

Webhooks are admin-only. In the dashboard, open **Admin → Webhooks**
(`/admin/webhooks`) as an organization admin and add an endpoint:

- **Endpoint URL** — a public `https://` (or `http://`) URL. URLs with embedded
  credentials and URLs resolving to private/loopback addresses are rejected.
- **Signing secret** — your shared secret used for HMAC-SHA256. Leave blank to
  generate a random secret; it is shown once and never returned again. It is
  stored encrypted at rest.
- **Events** — pick a subset of events, or select none to receive every event.
- **Active** — pause delivery without deleting the endpoint.

Each organization can have any number of endpoints. Admins manage endpoints via
the Convex functions `private.webhooks.list`, `private.webhooks.upsert`, and
`private.webhooks.remove`, which require the `admin` role.

## Events

Every event is delivered as a single JSON `POST`. Event `data` fields are
additive; treat unknown fields as forwards-compatible.

| Event                    | When it fires                                                      |
| ------------------------ | ------------------------------------------------------------------ |
| `conversation.created`   | A conversation is created (web widget or WhatsApp channel).        |
| `conversation.escalated` | A conversation is escalated to a human operator.                   |
| `conversation.resolved`  | A conversation is marked resolved.                                 |
| `message.created`        | A user, assistant, or operator message is added to a conversation. |
| `rating.created`         | A CSAT rating is received (answer thumbs or post-handoff score).   |
| `handoff.created`        | A warm-handoff packet is created for an escalated conversation.    |

Envelope:

```json
{
	"id": "event-id",
	"type": "message.created",
	"organizationId": "org_...",
	"occurredAt": 1735689600000,
	"data": {}
}
```

`occurredAt` is Unix epoch milliseconds. Event payload examples:

```json
{
	"conversationId": "...",
	"threadId": "...",
	"organizationId": "...",
	"contactSessionId": "...",
	"status": "unresolved"
}
```

`conversation.created`, `conversation.escalated`, `conversation.resolved`

```json
{
	"conversationId": "...",
	"threadId": "...",
	"organizationId": "...",
	"messageId": "...",
	"role": "user",
	"text": "...",
	"at": 1735689600000
}
```

`message.created` — `role` is `user`, `assistant`, or operator; `at` is epoch
milliseconds; `messageId` and `agentName` are present when known.

```json
{
	"organizationId": "...",
	"conversationId": "...",
	"contactSessionId": "...",
	"kind": "answer",
	"target": "...",
	"value": "up"
}
```

`rating.created` — `kind` is `answer` (`value` `"up"`/`"down"`) or `handoff`
(`value` `1`–`5`).

```json
{
	"organizationId": "...",
	"conversationId": "...",
	"threadId": "...",
	"intentKey": "...",
	"intentLabel": "...",
	"citations": [],
	"draftReply": "...",
	"createdAt": 1735689600000
}
```

`handoff.created`

## Request headers

Each delivery includes:

| Header                     | Value                                              |
| -------------------------- | -------------------------------------------------- |
| `Content-Type`             | `application/json`                                 |
| `X-Askly-Signature`        | `sha256=<hex>` HMAC-SHA256 signature (see below)   |
| `X-Askly-Timestamp`        | Unix epoch **seconds** when the request was signed |
| `X-Askly-Event`            | Event type, e.g. `conversation.created`            |
| `X-Askly-Event-Id`         | Unique event id                                    |
| `X-Askly-Organization-Id`  | Organization id                                    |
| `X-Askly-Delivery-Attempt` | `1`, `2`, or `3`                                   |

## Signature verification

The signature is `HMAC_SHA256(secret, signedPayload)` rendered as lowercase hex,
where `signedPayload = X-Askly-Timestamp + "." + rawBody` and `rawBody` is the
exact request body string. Compare in constant time. Reject if
`|now - X-Askly-Timestamp|` exceeds your tolerance (e.g. 300 seconds) to block
replays.

Node.js:

```js
import crypto from "node:crypto";

function verify(rawBody, headers, secret) {
	const timestamp = headers["x-askly-timestamp"];
	const received = headers["x-askly-signature"] ?? "";
	const expected =
		"sha256=" +
		crypto
			.createHmac("sha256", secret)
			.update(`${timestamp}.${rawBody}`)
			.digest("hex");
	const a = Buffer.from(received);
	const b = Buffer.from(expected);
	if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
	if (Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp)) > 300)
		return false;
	return true;
}
```

Python:

```python
import hashlib, hmac, time

def verify(raw_body: bytes, headers, secret: str) -> bool:
    timestamp = headers["X-Askly-Timestamp"]
    received = headers.get("X-Askly-Signature", "")
    signed = timestamp.encode() + b"." + raw_body
    expected = "sha256=" + hmac.new(secret.encode(), signed, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(received, expected):
        return False
    return abs(time.time() - int(timestamp)) <= 300
```

Return any `2xx` to acknowledge. Delivery is at-least-once; deduplicate on
`X-Askly-Event-Id`.

## Retry semantics

Minimal retries: on a network error, timeout, or non-`2xx` response the event is
retried up to **3 total attempts** with backoff (~1s then ~5s), then dropped. No
retry is made for a deleted or paused endpoint. Retried deliveries carry the
same event `id` and increment `X-Askly-Delivery-Attempt`. Keep your handler
idempotent. Your endpoint must respond within 10 seconds.

## Slack recipe

1. Create a Slack app with **Incoming Webhooks** enabled, add it to a channel,
   and copy the webhook URL (`https://hooks.slack.com/services/...`), or create a
   **Workflow Builder** webhook. Slack incoming webhooks expect a JSON body with
   a `text` field, so route Askly through a tiny relay, or use Slack Workflow
   Builder which accepts arbitrary JSON key/values.
2. In **Admin → Webhooks**, add the URL as an endpoint, pick a signing secret,
   and select events such as `conversation.escalated`, `handoff.created`, and
   `rating.created`.
3. If pointing directly at a Slack incoming webhook, add a relay that verifies
   `X-Askly-Signature` and reposts `{"text": ...}`. Example relay body:

```js
const text =
	event.type === "conversation.escalated"
		? `Conversation ${event.data.conversationId} escalated to a human`
		: `Askly event: ${event.type}`;
await fetch(SLACK_URL, {
	method: "POST",
	headers: { "Content-Type": "application/json" },
	body: JSON.stringify({ text }),
});
```

4. Optional hardening: forward `X-Askly-Timestamp` + `X-Askly-Signature` to your
   relay and verify before posting to Slack (see verification above).

## Zapier recipe

1. In Zapier, create a **Zap** with trigger **Webhooks by Zapier → Catch Hook**.
   Copy the `https://hooks.zapier.com/hooks/catch/...` URL Zapier gives you.
2. In **Admin → Webhooks**, add that URL as an endpoint, set a signing secret,
   and choose events (e.g. `message.created`, `rating.created`,
   `handoff.created`) or none for all.
3. Send a test event, then in Zapier **Test trigger** to inspect the envelope
   (`type`, `organizationId`, `occurredAt`, `data.*`).
4. Add a **Filter** step on `type`, and an **Action** (Slack message, Gmail,
   Google Sheets row, etc.) mapping `data.conversationId`, `data.threadId`,
   `data.text`, `data.value`, etc.
5. To verify the signature in Zapier, add a **Code by Zapier** step first that
   recomputes `sha256=<hmac-sha256(secret, X-Askly-Timestamp + "." + body)>`
   from the raw body and stops the Zap if it does not match `X-Askly-Signature`.
