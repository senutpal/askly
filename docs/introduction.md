# Introduction to Askly

Askly is an open-source AI support agent for organizations, grounded in their own
documents. It combines **retrieval-augmented generation**, **voice AI**, and a
**Next.js dashboard** to provide automated support capable of handling many
concurrent conversations.

Support teams, operations groups, and any organization with a document library can
use Askly to turn static policies and guides into instant, accurate answers.

## The challenge

Most support systems were not designed for document-heavy organizations.

- **Language barriers.** Many tools handle one language well and leave users who
  prefer a regional language waiting for a human.
- **Information silos.** Critical knowledge sits inside PDFs, internal wikis, and
  policy folders that are difficult to search.
- **Repetitive strain.** Staff answer the same questions daily instead of focusing
  on complex cases.
- **Limited availability.** Questions arrive outside office hours, but staffing
  does not scale with demand.

## The solution

Askly pairs a real-time chat widget with a retrieval pipeline and an administrative
dashboard.

| Capability                 | What it does                                                                |
| -------------------------- | --------------------------------------------------------------------------- |
| Multilingual conversations | Detects the visitor's language and responds naturally.                      |
| Context-aware retrieval    | Searches organization documents with vector similarity before answering.    |
| Voice and text             | Offers the same assistant through chat or a Vapi voice call.                |
| Smart escalation           | Hands complex conversations to human operators with context intact.         |
| Knowledge management       | Ingests PDFs and crawled website content into an organization-scoped index. |
| Real-time monitoring       | Streams conversations and metrics to the dashboard.                         |

> [!NOTE] Grounded by default
> Askly answers from the organization's own knowledge base. When the retrieved
> context is insufficient, it can escalate instead of inventing an answer.

## Core capabilities

- **Automatic language handling** for visitors who write or speak in a different
  language from the organization's primary content.
- **Conversation memory** so follow-up questions keep their context.
- **Document ingestion** for PDFs, text files, and web pages.
- **Voice calls** through Vapi, with public credentials fetched from the backend.
- **Analytics** for query volume, response behavior, satisfaction, and knowledge
  gaps.
- **Organization isolation** so every query is scoped to the right tenant.

## Modern architecture

| Layer          | Stack                                                                       |
| -------------- | --------------------------------------------------------------------------- |
| Frontend       | Next.js 15, React 19, Tailwind CSS, shadcn/ui                               |
| Backend and AI | Convex serverless backend, Google Gemini, OpenAI-compatible providers, Vapi |
| Tooling        | Turborepo, pnpm, Biome, GitHub Actions                                      |
| Authentication | Clerk organizations and JWTs                                                |

The dashboard and widget are separate Next.js applications. A small Vite loader in
`apps/embed` injects the widget into a host page. All persistent state, vector
search, and AI orchestration live in the Convex backend.

## Measurable impact

Teams that deploy Askly typically see a large reduction in repetitive front-desk
questions, faster first responses, and better coverage outside office hours. The
dashboard makes those changes measurable: track resolution volume, peak hours,
unanswered questions, and satisfaction scores, then feed the gaps back into the
knowledge base.

## Next steps

- Follow [Quick Start](quick-start.md) to run the project locally.
- Read [Setup](setup.md) for Clerk, Convex, and environment configuration.
- Read [Architecture](architecture.md) for the data flow and retrieval internals.
- Use [Widget Integration](integration.md) to put Askly on a website.
