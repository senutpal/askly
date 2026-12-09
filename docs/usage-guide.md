# Usage Guide

This guide is for administrators who run Askly day to day: creating an
organization, loading knowledge, configuring the widget, monitoring
conversations, and managing the team.

## Create your organization

1. Open the dashboard and sign in with Clerk.
2. Create or select an organization when prompted.
3. Open **Settings → Organization** and copy the organization ID.
4. Use that ID in the widget embed snippet.

> [!NOTE] One organization per knowledge base
> Documents, conversations, analytics, and widget settings are scoped to an
> organization. Create separate organizations when teams must not share data.

## Manage the knowledge base

The knowledge base is the foundation of accurate answers. Load the documents that
staff would consult when answering the same question.

### Upload files

1. Open **Files** in the dashboard sidebar.
2. Select PDFs or supported text documents.
3. Wait for extraction and indexing to finish.
4. Check the document status before testing the widget.

The pipeline parses text, splits it into chunks, creates vector embeddings, and
stores them for retrieval. Large files take longer; watch the dashboard for
failures.

### Crawl a website

1. Open **Integrations → Web Crawling**.
2. Enter the public site URL.
3. Choose a depth. A depth of one to three is usually enough.
4. Review the pages before indexing.
5. Re-run the crawl when the site changes.

> [!TIP] Improve accuracy with better sources
> Upload policies, handbooks, product guides, onboarding documents, and FAQs.
> Remove obsolete documents instead of leaving contradictory versions in the
> index.

### Embeddings and provider changes

Askly generates 3072-dimensional embeddings with Google Gemini
(`gemini-embedding-001`) or OpenAI (`text-embedding-3-large`). Each provider has
its own vector namespace. After a provider switch, existing documents are not
searched until they are uploaded again.

## Configure the widget

| Setting           | Recommended starting point                                        |
| ----------------- | ----------------------------------------------------------------- |
| Greeting          | One or two sentences describing what the assistant knows.         |
| Quick suggestions | The three most common questions from analytics.                   |
| Voice             | Add a Vapi assistant ID only after the chat experience works.     |
| Position          | Bottom-right unless another floating action occupies that corner. |
| Branding          | Match the organization's name, logo, and primary color.           |

Test every change in the widget preview before publishing it to a production site.

## Monitor conversations and analytics

The dashboard provides three views that answer different questions.

### Conversations

Watch interactions in real time. Inspect the visitor's messages, the assistant's
answers, and any handoff state. Operators can take over a conversation when the
assistant escalates or the visitor asks for a person.

### Knowledge gaps

Review questions where the assistant had low confidence or could not find a
source. Each gap is a candidate for a new document or an improved answer.

### Metrics

Track total volume, peak usage, response times, handoff rate, and satisfaction
scores. Use the trends to decide when to staff operators and what to document
next.

> [!TIP] Review weekly
> A short weekly review catches stale documents before visitors do. Compare the
> top questions with the documents that were indexed most recently.

## Team and security

### Invite members

1. Open **Settings → Organization → Invite Members**.
2. Enter email addresses.
3. Assign a role.

| Role   | Permissions                                                    |
| ------ | -------------------------------------------------------------- |
| Admin  | Full access, including billing, settings, and team management. |
| Member | View conversations and analytics; manage day-to-day support.   |

### Plugin security

Vapi and AI provider credentials are entered through **Settings → Plugins**. The
backend encrypts them with AES-256-GCM using `MASTER_KEY`, and private keys are
never sent to the widget. Rotate a plugin credential immediately if it is exposed.

## Best practices

- Update the knowledge base when policies, prices, or processes change.
- Monitor conversations daily and review analytics weekly.
- Keep quick suggestions aligned with the current top questions.
- Respond quickly when a conversation is escalated to a human.
- Re-upload documents after changing embedding providers.
- Remove duplicate or outdated documents so retrieval does not choose between
  conflicting answers.

## Need help?

- See [Troubleshooting](troubleshooting.md) for common errors.
- See [Widget Integration](integration.md) for embed details.
- Report product issues on the [GitHub issue tracker](https://github.com/senutpal/askly/issues).
