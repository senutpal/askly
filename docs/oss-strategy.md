# Open-source and open-core strategy

This document records the licensing and open-core decision for Askly
(P6-13, issue #68). It summarizes project policy; the text in
[LICENSE](../LICENSE) controls the actual grant. This is not legal advice.

## Decision summary

- Askly is licensed under the GNU General Public License v3 (GPL-3.0). The
  full core product in this repository is open source under that license.
- Open-core is decided as follows: product functionality is not withheld
  from this repository to upsell a proprietary edition. Features that are
  part of the product land here, under GPL-3.0.
- Commercial activity around Askly is built on operating and supporting
  the software (hosting, managed deployment, support, services), not on
  keeping the core product closed. Anyone may also self-host, modify,
  redistribute, and charge for copies or support under GPL-3.0.
- Every workspace manifest (`package.json`, `apps/*/package.json`,
  `packages/*/package.json`) states the same metadata: `"license":
  "GPL-3.0"`, `"private": true`, and repository
  `git+https://github.com/senutpal/askly.git`. No manifest may state a
  different license (for example `PROPRIETARY`).

## Why GPL-3.0

Askly handles an organization's own documents and customer conversations,
and is often embedded in other organizations' public websites. GPL-3.0
copyleft is chosen so that trust does not depend on trusting one
operator:

- Anyone can read, run, study, modify, and audit the exact code that
  answers their users' questions, including how retrieval, provider
  selection, and credential encryption work.
- If someone distributes a modified version of the covered work, GPL-3.0
  requires that recipients receive the corresponding source under the
  same license. A fork cannot close off improvements to the GPL-covered
  core.
- Self-hosters keep the freedom to leave any hosted provider. The code,
  deployment guide, environment reference, and local compose stack are in
  this repository, so leaving does not mean losing the product.

The trade-off is accepted deliberately: GPL-3.0 is a stronger obligation
than a permissive license (such as MIT or Apache-2.0) for anyone
distributing modified versions. It is not a restriction on use, on running
a modified version for your own organization, on charging for support or
hosting, or on combining Askly with your own separate works within the
license terms. GPL-3.0 also does not contain the AGPL network-use
condition; network use without distribution is governed by the license
as written in [LICENSE](../LICENSE).

## What is open source

Everything in this repository is released under GPL-3.0 unless a file
states a different license for a third-party component (see dependency
hygiene below). That includes:

- The full core product: `apps/web` (dashboard and public pages),
  `apps/widget` (chat UI), and `apps/embed` (the `widget.js` loader).
- The Convex backend in `packages/backend`: schema, public/private/system
  functions, retrieval/RAG, AI provider adapters, and HTTP webhooks.
- Shared code: `packages/shared`, `packages/ui`, and
  `packages/typescript-config`.
- The adapters and connectors that ship in this repository: AI providers
  (OpenAI, Google, Anthropic via the AI SDK), Clerk authentication,
  Convex deployment, Vapi voice, and the inbound WhatsApp and Instagram
  webhook endpoints.
- Self-hosting material: `docker-compose.yml`, `.env.example`,
  `packages/backend/convex/.env.example`, and the deployment and
  environment guides under `docs/`. Note that self-hosting still means
  operating your own Clerk, Convex, and AI provider accounts with your
  own keys; the repository provides the code and configuration shape, not
  credentials or running infrastructure.
- Evals: the golden sets and configuration in `evals/` and the offline
  scoring CLI and CI gate in `scripts/evals/`.
- Project documentation, scripts, and CI configuration.

## Self-hosting versus hosted/commercial boundaries

The boundary is between the open-source product and the operation of a
service, not between an open "lite" product and a closed paid product.

In this repository and under GPL-3.0:

- Self-hosting the complete product, including modifying it for your own
  organization.
- Redistributing the original or a modified version, with source, under
  GPL-3.0 — including for a fee, and including as a paid hosted service,
  provided distributed covered works comply with the license.
- Offering paid support, installation, migration, training, or custom
  integration around Askly.

Outside this repository, and not licensed by [LICENSE](../LICENSE):

- Hosted/managed operations: running production infrastructure for
  customers (accounts, uptime, backups, monitoring, upgrades) and the
  associated billing, support terms, and service-level commitments.
  This repository currently contains no hosted service, billing system,
  or proprietary edition; deployment material describes operators setting
  up their own accounts. If a hosted offering is operated elsewhere, its
  operational code and business data are separate from the GPL-covered
  core in this repository.
- A future proprietary component, only if it is genuinely separate:
  developed and distributed as its own work, not as a modified or
  combined part of the GPL-covered core, and only after the boundary is
  reviewed and this document is amended. Product features must not be
  quietly moved out of this repository to create a closed edition.

Anyone considering combining GPL-covered Askly code with proprietary code
for distribution should get legal advice on how GPL-3.0 applies to that
specific combination before distributing it.

## Trademark and branding

GPL-3.0 grants copyright permissions for the code; it does not grant
rights in the Askly name or branding.

- You may refer factually to Askly (for example, "based on Askly" or
  "runs a modified version of Askly") and must keep required license and
  copyright notices.
- Do not present a fork or a hosted service as the official Askly product
  or as endorsed or operated by the Askly project, and do not use Askly
  branding in a way that implies such endorsement.
- Forks distributed to others should use their own product name for the
  fork as distributed, while preserving attribution and the license
  notices inside the work.

## Contributor licensing expectations

- By submitting a contribution (pull request, patch, or other material
  intended for this repository), you agree that your contribution will be
  licensed under GPL-3.0, the same license as the project, consistent
  with the statement in `CONTRIBUTING.md` and the in-app contributing
  docs.
- You must have the right to submit the contribution under that license:
  it must be your own work or material you are authorized to license,
  and it must not silently include third-party code or assets under
  incompatible terms. Call out any third-party material and its license
  in the pull request.
- No contributor license agreement (CLA) is required today. If one is
  ever introduced, it must be documented in this file and
  `CONTRIBUTING.md` before it is required.
- Contributions follow [CONTRIBUTING.md](../CONTRIBUTING.md) (including
  the no-tests policy, no-new-dependencies rule, and verification gate)
  and the [Code of Conduct](../CODE_OF_CONDUCT.md). Security reports go
  through [SECURITY.md](../SECURITY.md), not public issues.

## Governance

- Maintainers of `senutpal/askly` review and merge contributions.
  Licensing and open-core decisions are maintainer decisions recorded in
  writing: changing the project license, moving product functionality
  out of this repository into a proprietary edition, or introducing a
  CLA requires an owner-approved amendment to this document, not a
  silent `package.json` edit.
- A license change cannot retroactively relicense contributions already
  received from their copyright holders; any future relicensing would
  need the relevant holders' permission and legal review.
- Routine metadata fixes that bring a manifest into line with this
  document (license, repository, private) are maintenance, not a
  licensing change, and should be verified with
  `pnpm install --frozen-lockfile` (metadata-only changes must not
  require lockfile churn).

## Dependency license hygiene

- No new dependency without owner approval ([CONTRIBUTING.md](../CONTRIBUTING.md)).
  Before approval, check the dependency's license for compatibility with
  distributing Askly under GPL-3.0. Permissive licenses (for example MIT,
  Apache-2.0, BSD, ISC) are generally compatible; strong-copyleft,
  proprietary, source-available, or otherwise GPL-incompatible terms
  must not be added to the distributed core.
- Keep third-party license and copyright notices intact for bundled or
  generated material that carries them (for example the SIL Open Font
  License notice for the bundled Inter font). Removing a notice does not
  remove the obligation.
- The monthly dependency and security review in [SECURITY.md](../SECURITY.md)
  (including Dependabot pull requests and `pnpm check:audit`) is the
  cadence for re-checking dependencies; a license incompatibility found
  there is fixed by upgrading, replacing, or removing the dependency,
  with the outcome recorded in the pull request.
- `"private": true` on every workspace manifest prevents accidental
  publication to a package registry. It does not make the code
  proprietary; the `license` field states the terms for the source in
  this repository. A manifest must not pair `private: true` with a
  public `publishConfig`, which contradicts it.

## Keeping metadata consistent

New workspace packages must copy the standard metadata block (`license`,
`repository`, `private`) from an existing manifest. Reviewers should
reject a manifest whose license differs from `GPL-3.0` or that omits the
repository field. The canonical license text is [LICENSE](../LICENSE);
the canonical repository is `https://github.com/senutpal/askly`.
