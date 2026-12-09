# API Reference

Askly exposes a small JavaScript API for the embed widget and a set of public
Convex functions used by the widget. Dashboard and private backend functions are
not part of this reference; they remain protected by Clerk.

## Widget JavaScript API

The embed loader reads `data-organization-id` and optional `data-position`,
renders the launcher, and exposes `window.AsklyWidget`.

### `init(config)`

Re-initializes the widget with a different organization or position. Omitted
options keep their current values. The embed script must already be loaded with a
`data-organization-id` attribute.

```javascript widget-api.js
window.AsklyWidget.init({
	organizationId: "org_xxxxxxxx",
	position: "bottom-right",
});
```

| Option           | Type                              | Description                                                   |
| ---------------- | --------------------------------- | ------------------------------------------------------------- |
| `organizationId` | `string`                          | Organization to connect. If omitted, keeps the current value. |
| `position`       | `"bottom-right" \| "bottom-left"` | Launcher placement. If omitted, keeps the current value.      |

> [!NOTE] Theming is not an init option
> Colors, logo, font, branding, default position, and proactive triggers are
> saved in widget settings and applied by the widget. There is no theme or style
> argument on the JavaScript API.

### `show()`

Opens the widget interface and updates the launcher state.

```javascript widget-api.js
window.AsklyWidget.show();
```

### `hide()`

Closes the widget interface and restores the launcher icon.

```javascript widget-api.js
window.AsklyWidget.hide();
```

### `destroy()`

Removes the widget from the DOM and cleans up its listeners. Call `init({})` to
render it again; the page does not need to reload.

```javascript widget-api.js
window.AsklyWidget.destroy();
```

## Authentication model

Public widget functions do not require a Clerk JWT. The widget issues a
short-lived challenge, creates a contact session, and passes `contactSessionId` to
session-scoped functions. Organization lookups only need `organizationId`.

Dashboard and private functions require a Clerk JWT and an organization
membership. Contact sessions expire after 24 hours. Challenge tokens are
single-use and expire after 60 seconds.

```typescript widget-session.ts
const { token } = await convex.mutation(api.public.challenges.issue, {
	organizationId,
});

const contactSessionId = await convex.mutation(
	api.public.contactSessions.create,
	{
		name,
		email,
		organizationId,
		challengeToken: token,
	},
);

const conversationId = await convex.mutation(api.public.conversations.create, {
	contactSessionId,
});
```

## Convex public API

The endpoint catalog below is generated from the exported public functions in
`packages/backend/convex/public`. Run `pnpm generate:api-reference` after adding or
removing a public function, then update `api-reference-copy.ts` so every endpoint
has a description.

<!-- slot: api-endpoints -->

## Data models

### Public conversation

```typescript types/conversation.ts
interface PublicConversation {
	_id: Id<"conversations">;
	status: "unresolved" | "escalated" | "resolved";
	threadId: string;
	handoffAt?: number;
	humanControlled?: boolean;
	operatorAvailability?: {
		status: "online" | "away";
		onlineOperators: number;
		lastSeenAt: number | null;
		availableLastSeenAt: number | null;
		windowMs: number;
	};
}

interface PublicConversationListItem {
	_id: Id<"conversations">;
	_creationTime: number;
	status: "unresolved" | "escalated" | "resolved";
	organizationId: string;
	threadId: string;
	lastMessage: {
		text: string;
		role: "user" | "assistant" | "system" | "tool";
		at: number;
		agentName?: string;
	} | null;
}
```

### Widget settings

```typescript types/settings.ts
interface WidgetSettings {
	_id: Id<"widgetSettings">;
	_creationTime: number;
	organizationId: string;
	greetMessage: string;
	defaultSuggestions: {
		suggestion1?: string;
		suggestion2?: string;
		suggestion3?: string;
	};
	vapiSettings: {
		assistantId?: string;
		phoneNumber?: string;
	};
	theming?: {
		colors?: {
			primary?: string;
			background?: string;
			text?: string;
			surface?: string;
		};
		logo?: string;
		font?: string;
		position?: "bottom-right" | "bottom-left";
		branding?: { name?: string; url?: string; showPoweredBy?: boolean };
	};
	proactiveTriggers?: Array<{
		id?: string;
		type: "page" | "dwell" | "intent";
		match?: { url?: string; afterMs?: number; keywords?: string[] };
		message: string;
		action?: "prompt" | "open-chat";
		limits?: { maxPerSession?: number; cooldownMs?: number };
	}>;
	updatedAt?: number;
}
```

## Error handling and limits

| Error code     | Meaning                                                               |
| -------------- | --------------------------------------------------------------------- |
| `UNAUTHORIZED` | Invalid or expired contact session or challenge token.                |
| `FORBIDDEN`    | The contact session does not own the conversation or organization.    |
| `NOT_FOUND`    | The conversation, document, organization, or settings were not found. |
| `BAD_REQUEST`  | Invalid input, a resolved conversation, or an oversized message.      |
| `RATE_LIMITED` | A session or organization limit was reached. Includes `retryAfterMs`. |

Rate limits:

- Messages are limited per contact session and per organization.
- Conversations, challenges, contact sessions, and organization validation have
  their own limits.
- Askly's rate limits return `RATE_LIMITED` with `retryAfterMs`. Provider
  throttling may return a different error.
- File storage accepts up to 10 MB per upload and 500 files per organization.
- AI inference is subject to the configured provider limits.

## Webhooks (beta)

Configure endpoints in the dashboard at **Admin → Webhooks** (admin only).
Endpoints subscribe to selected events:

- `conversation.created`
- `conversation.escalated`
- `conversation.resolved`
- `message.created`
- `rating.created`
- `handoff.created`

All payloads are signed with `X-Askly-Signature` (HMAC-SHA256) using the
per-endpoint secret. Verify the signature before trusting a payload, and rotate the
secret if it is exposed. Recipes for Slack and Zapier are in the
[webhooks guide](webhooks.md).

## Related guides

- [Widget Integration](integration.md) for installation and framework examples.
- [Architecture](architecture.md) for the request lifecycle.
- [Troubleshooting](troubleshooting.md) for authentication and rate-limit errors.
