# Customization

Customize the widget's appearance, greetings, suggestions, voice behavior, and
knowledge sources from the dashboard. Most changes apply without a redeploy; the
widget reads its settings from the backend when it loads.

## Widget settings

Open **Customization** in the dashboard sidebar. The page groups settings into
greeting, suggestions, voice, appearance, and knowledge base. Save each section
before moving on. Settings are stored per organization and propagate to the widget
through a reactive query.

> [!TIP] Preview before publishing
> Open the widget from the dashboard preview or the standalone widget app to
> verify changes before updating a production site.

## Greeting message

The greeting is the first message a visitor sees when the widget opens. Keep it
short and tell the visitor what the assistant can help with.

Examples:

- "Hi! I can help with policies, products, and common questions. What would you
  like to know?"
- "Welcome to support. Ask me about our processes, FAQs, or documentation."

> [!NOTE] Keep it concise
> One or two sentences work best. A long greeting pushes the conversation input
> below the fold on small screens.

## Quick suggestions

Quick suggestions are pill-shaped buttons shown inside the chat. They guide
visitors toward high-value questions and reduce the blank-page problem.

- Configure up to three suggestions.
- Suggestions trigger an immediate prompt when clicked.
- Update them when analytics shows a new top question.

Good patterns:

- "Where can I find the handbook?"
- "How do I update my billing details?"
- "What are your support hours?"

## Voice assistant

Askly can add a call button to the widget header through Vapi.

| Setting      | Required | Purpose                                                              |
| ------------ | -------- | -------------------------------------------------------------------- |
| Assistant ID | Yes      | Copied from the Vapi dashboard after creating an assistant.          |
| Phone number | No       | Shows a phone number visitors can dial instead of using the browser. |

The call button hides automatically when no assistant ID is configured. Voice
calls require an active Vapi subscription and a public API key made available by
the backend; the private key never reaches the browser.

## Knowledge base

The assistant's answers are only as good as the documents behind them.

### File uploads

Upload PDFs, text documents, and other supported files from the dashboard. Askly
extracts text, splits it into chunks, creates embeddings, and indexes the chunks
for retrieval.

- Policies and handbooks.
- Product or service guides.
- Location, contact, and hours information.
- Frequently asked questions.

### Web crawling

Point the crawler at a public site, choose a depth, and select the content to
index. The crawler respects `robots.txt` and re-indexes on demand.

> [!IMPORTANT] Embeddings are provider-specific
> Askly can generate embeddings with Google Gemini or OpenAI. Each provider has
> its own vector namespace. After switching providers, re-upload existing
> documents before expecting them to be searchable.

## Organization settings

| Section  | What it controls                                                  |
| -------- | ----------------------------------------------------------------- |
| Identity | The organization name shown in the dashboard and widget branding. |
| Team     | Invitations and membership for dashboard users.                   |
| Roles    | Admin and member permissions. Admins manage billing and settings. |

## Widget positioning

Control the launcher position with the `data-position` attribute on the embed
script.

```html embed-snippet
<script
  src="https://your-domain.com/widget.js"
  data-organization-id="org_xxxxxxxx"
  data-position="bottom-right"
></script>
```

Supported values are `bottom-right` (default) and `bottom-left`. Use the left
position when the site already has a back-to-top button or another floating action
on the right.

## Advanced configuration

### Theming

Colors, logo, font, branding, default position, and proactive triggers are stored
in widget settings and applied by the widget. They are not arguments to the
JavaScript API. Change them in the dashboard so the configuration survives
reloads and is shared across every page.

### Proactive triggers

Proactive triggers show a message after a page match, a dwell time, or an intent
keyword match. Each trigger has:

- A type: `page`, `dwell`, or `intent`.
- Optional matching rules such as a URL, a delay, or keywords.
- A message and an action: `prompt` or `open-chat`.
- Optional limits such as a maximum per session and a cooldown.

### System prompts

The core assistant instructions live in the backend code. Developers can adjust
the prompt and tool definitions in `packages/backend/convex/private/chat.ts`, then
deploy the backend. Keep changes reviewable and verify them with a real
conversation.

## Verify changes

1. Save the setting in the dashboard.
2. Reload the widget or the host page.
3. Confirm the greeting, suggestions, and appearance.
4. Send a test question and check that the answer uses the intended documents.
5. Check the dashboard conversation log for the test interaction.

> [!TIP] Cached assets
> If the widget looks unchanged, perform a hard refresh or clear the site cache.
> The embed script itself may also be cached by the browser or CDN.
