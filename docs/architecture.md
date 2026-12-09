# Architecture

Askly is a monorepo with three applications and a serverless backend. This page
describes the components, the request lifecycle, the retrieval pipeline, and the
security boundaries that keep organizations isolated.

## High-level overview

```text system-architecture.txt
┌─────────────────────────────────────────────────────────────┐
│                    User's Website                           │
│  ┌──────────────────────────────────────────────────────┐   │
│  │         Embed Script (Vite)                          │   │
│  │  • Single script tag integration                     │   │
│  │  • Loads widget in an iframe                         │   │
│  └────────────────┬─────────────────────────────────────┘   │
└───────────────────┼─────────────────────────────────────────┘
                    │
                    ├─────────────────────────┐
                    ▼                         ▼
          ┌─────────────────┐       ┌─────────────────┐
          │  Widget App     │       │  Web Dashboard  │
          │  (Next.js)      │       │  (Next.js)      │
          ├─────────────────┤       ├─────────────────┤
          │ • Chat UI       │       │ • Admin panel   │
          │ • Voice calls   │       │ • Conversations │
          └────────┬────────┘       └────────┬────────┘
                   │                         │
                   └────────┬────────────────┘
                            │
                            ▼
                  ┌──────────────────┐
                  │  Convex Backend  │
                  │  (Serverless)    │
                  └────────┬─────────┘
                           │
            ┌──────────────┼──────────────┐
            ▼              ▼              ▼
    ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
    │   Gemini    │ │    Vapi     │ │   Clerk     │
    │     AI      │ │   (Voice)   │ │   (Auth)    │
    └─────────────┘ └─────────────┘ └─────────────┘
```

## Core components

| Component       | Location                         | Responsibility                                                |
| --------------- | -------------------------------- | ------------------------------------------------------------- |
| Embed loader    | `apps/embed`                     | Injects the widget iframe and reads data attributes.          |
| Widget app      | `apps/widget`                    | Visitor chat UI, voice calls, and contact-session flows.      |
| Web dashboard   | `apps/web`                       | Organizations, documents, settings, conversations, analytics. |
| Convex backend  | `packages/backend`               | Database, vector search, AI orchestration, webhooks.          |
| Shared packages | `packages/shared`, `packages/ui` | Configuration, shared types, and UI primitives.               |

The embed loader is intentionally small. It creates the iframe, forwards the
organization and position configuration, and exposes `window.AsklyWidget` for
show, hide, destroy, and re-initialization.

## Request lifecycle

1. **Visitor interaction.** The visitor sends a message from the widget. The UI
   updates optimistically while the mutation travels to Convex.
2. **Session validation.** The backend verifies the contact session and the
   organization that owns the conversation.
3. **Context retrieval.** The backend embeds the prompt and searches the
   organization's vector namespace for relevant document chunks.
4. **Answer generation.** The retrieved chunks, conversation history, and system
   prompt are sent to the configured language model.
5. **Streaming and persistence.** The response is stored and streamed back through
   Convex reactive queries. The dashboard sees the same update in real time.

## Retrieval-augmented generation

### Ingestion

Uploaded files are parsed, cleaned, and split into semantic chunks. Website
crawls follow the same path after extracting readable text. Unsupported or empty
files are marked as failed so an operator can fix the source.

### Indexing

Each chunk becomes a vector embedding. The embedding provider determines the
vector namespace, so Gemini and OpenAI embeddings are never mixed. Chunks retain
their document and organization identifiers for filtering.

### Retrieval

A prompt is embedded with the same provider, then compared against chunks in the
organization's namespace. The highest-scoring chunks become context for the
model. If no chunk clears the relevance threshold, the assistant can escalate or
return a grounded fallback instead of guessing.

## Technology stack

| Layer          | Tools                                                  |
| -------------- | ------------------------------------------------------ |
| Frontend       | Next.js 15, React 19, Tailwind CSS 4, shadcn/ui, Jotai |
| Backend        | Convex functions, Convex database, vector search       |
| AI             | Google Gemini, OpenAI-compatible providers, Vapi       |
| Authentication | Clerk organizations and JWTs                           |
| Tooling        | Turborepo, pnpm, Biome, TypeScript, GitHub Actions     |

## Security and isolation

### Multi-tenancy

Every document, conversation, setting, and analytics row belongs to an
organization. Public widget functions derive the organization from the contact
session and reject requests that do not own the conversation.

- Isolated knowledge bases.
- Separate conversation and analytics scopes.
- Organization validation through the Clerk backend API.

### Authentication

- Dashboard and private functions require a Clerk JWT.
- Public widget functions use a short-lived challenge and a 24-hour contact
  session instead of a full user login.
- Contact sessions are scoped to one organization.

### Secrets

Plugin credentials are encrypted at rest with AES-256-GCM using `MASTER_KEY`.
The backend can rotate the master key with versioned values while keeping older
ciphertext readable. Private provider keys never reach the widget or the browser.

## Designed for scale

Convex functions scale with demand, and the frontends are statically optimized
where possible. Static assets are served from a CDN. Because the widget talks to
Convex directly through reactive queries, there is no custom WebSocket server to
operate.

## Related guides

- [Setup](setup.md) for environment and service configuration.
- [Deployment](deployment.md) for production topology and rollback.
- [API Reference](api-reference.md) for public functions and data models.
