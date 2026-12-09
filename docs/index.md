# Documentation

Askly is an open-source AI support agent for organizations, grounded in their own
documents. It combines retrieval-augmented generation, optional voice calls, and a
real-time dashboard so support teams can answer questions accurately at any hour.

These guides cover installation, configuration, integration, deployment, and
day-to-day administration. Every in-app `/docs` page is rendered from Markdown
files in this repository, so the same content serves the website and the
repository.

> [!TIP] New here?
> Start with [Quick Start](quick-start.md) to run Askly locally, then read
> [Setup](setup.md) before pointing the app at production credentials.

## Start here

- [Introduction](introduction.md) explains the problem Askly solves and the
  capabilities it provides.
- [Quick Start](quick-start.md) clones the repository, installs dependencies, and
  boots the dashboard, widget, and embed loader.
- [Setup](setup.md) covers Clerk, Convex, and environment configuration for every
  application.
- [Features](features.md) tours the user-facing and administrative capabilities.

## Browse by task

| Task                                        | Guide                                 |
| ------------------------------------------- | ------------------------------------- |
| Understand the product                      | [Introduction](introduction.md)       |
| Run the project locally                     | [Quick Start](quick-start.md)         |
| Configure authentication and the backend    | [Setup](setup.md)                     |
| Put the widget on a website                 | [Widget Integration](integration.md)  |
| Change branding, greetings, and suggestions | [Customization](customization.md)     |
| Manage documents and conversations          | [Usage Guide](usage-guide.md)         |
| Understand the system design                | [Architecture](architecture.md)       |
| Ship to production                          | [Deployment](deployment.md)           |
| Call the public API                         | [API Reference](api-reference.md)     |
| Fix a problem                               | [Troubleshooting](troubleshooting.md) |
| Contribute to the project                   | [Contributing](contributing.md)       |

## Canonical sources

Environment variables are documented once in
[the environment reference](environment.md). Deployment steps are documented once
in [the deployment guide](deployment.md), which is also linked from the root
`README.md`. The public Convex endpoint manifest is generated from backend source
and rendered on the [API reference](api-reference.md) page.

## Project links

- [GitHub repository](https://github.com/senutpal/askly)
- [Issue tracker](https://github.com/senutpal/askly/issues)
- [Discussions](https://github.com/senutpal/askly/discussions)
- [Contributing guide](contributing.md)
- [Security policy](https://github.com/senutpal/askly/blob/main/SECURITY.md)
