# Platform Features

Askly combines a multilingual chat experience, a document-grounded AI pipeline,
and an administrative dashboard. This page tours the capabilities that matter to
visitors, support teams, and operators.

## Visitor experience

### 24/7 instant support

Askly answers common questions immediately, regardless of office hours. Visitors
do not wait in a queue for information that already exists in the knowledge base.

- Immediate answers to frequently asked questions.
- Availability on weekends and holidays.
- Consistent answers across every page where the widget is installed.

### Multilingual chat and voice

The assistant detects the visitor's language and responds in kind. Voice calls use
the same organization context through Vapi.

- Automatic language handling for chat.
- Real-time voice conversations through the Vapi integration.
- Mixed-language input supported by the underlying model.

### Context-aware conversations

Conversation memory lets visitors ask natural follow-up questions without
restating the context.

- Multi-turn context retention.
- Thread history stored per conversation.
- Escalation with the full thread available to a human operator.

### Cross-platform access

The widget is a responsive web application that runs in an iframe, so the same
experience works on desktop and mobile browsers. Future channels can reuse the
same public API.

## Administrative control

| Capability          | What administrators can do                                             |
| ------------------- | ---------------------------------------------------------------------- |
| Real-time dashboard | Monitor conversations, handoffs, and query volume as they happen.      |
| Knowledge base      | Upload PDFs and crawl websites, then inspect indexing status.          |
| Smart escalation    | Route complex conversations to human operators with context.           |
| Analytics           | Track popular questions, peak usage, satisfaction, and knowledge gaps. |
| Multi-tenancy       | Manage isolated organizations through Clerk.                           |
| Widget studio       | Set greetings, suggestions, branding, voice settings, and triggers.    |

### Knowledge base

Documents are parsed, chunked, embedded, and stored in an organization-scoped
vector index. The assistant retrieves relevant chunks before generating an answer.
Failed or unsupported files remain visible so operators can fix the source.

### Human handoff

When a question is too complex or the visitor asks for a person, Askly can hand
the conversation to an operator. The dashboard shows operator availability and the
visitor sees when a human joins.

### Analytics

The dashboard reports conversation volume, response behavior, satisfaction
ratings, and unanswered questions. Use knowledge gaps to decide which documents to
add next.

## Technical architecture

| Property         | Implementation                                                 |
| ---------------- | -------------------------------------------------------------- |
| Real-time sync   | Convex reactive queries and WebSockets.                        |
| Modern interface | Next.js 15, React 19, Tailwind CSS, and shadcn/ui.             |
| Universal embed  | A single script tag with optional programmatic control.        |
| Serverless scale | Convex functions scale with demand without a server to manage. |
| Grounded answers | Vector search over organization documents before generation.   |
| Voice            | Vapi assistants configured per organization.                   |

## Security and isolation

- Clerk JWTs protect dashboard and private backend functions.
- Public widget functions require a short-lived contact session instead of a Clerk
  JWT.
- Every query is scoped by organization.
- Plugin secrets are encrypted at rest with `MASTER_KEY`.
- Provider credentials are never exposed to the widget.

## Next steps

- See [Widget Integration](integration.md) to install the widget.
- See [Customization](customization.md) to change its behavior.
- See [Architecture](architecture.md) for the full data flow.
