# Shipping UI audit report

Point-in-time Lighthouse and axe-core results for the **deployed** Askly UI, not the
prototype. Measured 2026-12-01 against the production origins
`https://asklyxsen.vercel.app` and `https://askly-widget.vercel.app` in a signed-out
desktop session (1280x800, light colour scheme). The deployed build may lag local
`HEAD`. This is a concise summary; raw Lighthouse JSON (~3 MB across 15 routes) is
not committed.

## How to reproduce

Lighthouse 12.8.2 runs through `npx` with the installed Brave binary. No repository
dependency is added.

```sh
CHROME_PATH=/opt/brave-bin/brave npx lighthouse@12.8.2 \
  https://asklyxsen.vercel.app/docs \
  --only-categories=accessibility,best-practices,seo \
  --output=json --output-path=lh.json \
  --chrome-flags="--headless=new --no-sandbox --disable-gpu"
```

Repeat with each route in the table below and with `https://askly-widget.vercel.app/`.
Two runs hit a transient `NO_FCP` and were retried successfully.

axe-core 4.10.3 was injected into the live page in the attached browser (script
fetched at run time, not vendored) and run as:

```js
axe.run(document, {
	runOnly: {
		type: "tag",
		values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"],
	},
});
```

## Lighthouse results

`BP` is best practices. That score is **0.93 on every route** because the Google
Fonts stylesheet is blocked by the Content Security Policy; the widget additionally
logs a minified React #418 (hydration) error. Both appear in `errors-in-console`
and `inspector-issues` on all 15 routes, so they are omitted from the last column.

| Route                   | A11y | BP   |  SEO | Failed accessibility / SEO audits                                   |
| ----------------------- | ---: | ---- | ---: | ------------------------------------------------------------------- |
| `/`                     | 1.00 | 0.93 | 1.00 | none                                                                |
| `/docs`                 | 1.00 | 0.93 | 1.00 | none                                                                |
| `/docs/api-reference`   | 0.89 | 0.93 | 1.00 | button-name, color-contrast, heading-order                          |
| `/docs/architecture`    | 0.89 | 0.93 | 1.00 | button-name, color-contrast, heading-order                          |
| `/docs/contributing`    | 0.89 | 0.93 | 1.00 | button-name, color-contrast, heading-order                          |
| `/docs/customization`   | 0.89 | 0.93 | 1.00 | button-name, color-contrast, heading-order                          |
| `/docs/deployment`      | 0.89 | 0.93 | 1.00 | button-name, color-contrast, heading-order                          |
| `/docs/features`        | 0.98 | 0.93 | 1.00 | heading-order                                                       |
| `/docs/integration`     | 0.88 | 0.93 | 1.00 | button-name, color-contrast, heading-order                          |
| `/docs/introduction`    | 0.98 | 0.93 | 1.00 | heading-order                                                       |
| `/docs/quick-start`     | 0.85 | 0.93 | 0.92 | button-name, color-contrast, heading-order, target-size, robots-txt |
| `/docs/setup`           | 0.89 | 0.93 | 1.00 | button-name, color-contrast, heading-order                          |
| `/docs/troubleshooting` | 0.88 | 0.93 | 1.00 | button-name, color-contrast, heading-order                          |
| `/docs/usage-guide`     | 0.98 | 0.93 | 1.00 | heading-order                                                       |
| widget `/`              | 0.99 | 0.93 | 1.00 | aria-allowed-role                                                   |

A11y ranges from 0.85 (`/docs/quick-start`) to 1.00 (home and docs index); the
widget is 0.99. No route reached a performance score because performance was not
benchmarked here.

## axe-core results

axe reports more findings than Lighthouse because it includes landmark and
best-practice rules that Lighthouse does not weight. Counts are violation nodes.

| Rule                          | Impact   | Routes | Nodes |
| ----------------------------- | -------- | -----: | ----: |
| `color-contrast`              | serious  |     11 |   121 |
| `region`                      | moderate |     13 |    41 |
| `heading-order`               | moderate |     12 |    39 |
| `button-name`                 | critical |      9 |    36 |
| `landmark-main-is-top-level`  | moderate |     12 |    12 |
| `landmark-no-duplicate-main`  | moderate |     12 |    12 |
| `landmark-unique`             | moderate |     12 |    12 |
| `link-name`                   | serious  |     12 |    12 |
| `link-in-text-block`          | serious  |      2 |     7 |
| `scrollable-region-focusable` | serious  |      1 |     1 |
| `aria-allowed-role`           | minor    |      1 |     1 |

Route-specific notes:

- `/` has 11 `region` nodes; `/docs` has no violations.
- The 12 docs article pages each have exactly one `link-name` and one of each
  landmark rule; 9 of them also have unnamed copy buttons (`button-name`).
- `/docs/quick-start` adds `link-in-text-block` (5 nodes) and `/docs/setup` has
  2 more; `/docs/contributing` has one `scrollable-region-focusable`.
- Widget `/` has a single `aria-allowed-role`: `<main role="dialog">`.
- `color-contrast` is **incomplete** (not failed) on `/` (1 node),
  `/docs/architecture` (4), `/docs/deployment` (1), `/docs/features` (2), and
  `/docs/introduction` (4); `link-in-text-block` is incomplete on `/docs/setup`
  (1). These need manual review, which is tracked separately in P4-04.

## Follow-ups

- Name the docs copy buttons and fix skipped heading levels (P4-08, P4-13).
- Replace low-contrast `text-zinc-500` / `opacity-70` tokens and review the
  incomplete contrast nodes (P4-04).
- Correct the widget `<main role="dialog">` role and add focus handling (P4-07).
- Fix the blocked Google Fonts stylesheet and the widget hydration error (P4-16,
  P4-12).
- Repair the reported `robots.txt` issue and the small touch target on
  `/docs/quick-start` (P4-17).
