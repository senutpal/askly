const escapeHtml = (value) =>
	String(value)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");

const usd = (value) =>
	value >= 1 ? `$${value.toFixed(2)}` : `$${value.toFixed(4)}`;

const formatCount = (value) => new Intl.NumberFormat("en-US").format(value);

const formatMs = (ms) => {
	if (ms <= 0) return "—";
	if (ms < 1000) return `${Math.round(ms)} ms`;
	return `${(ms / 1000).toFixed(2)} s`;
};

const statCard = (label, value, hint) => `
	<div class="card stat">
		<span class="label">${escapeHtml(label)}</span>
		<p class="value">${escapeHtml(value)}</p>
		<span class="hint">${escapeHtml(hint)}</span>
	</div>`;

const answerRow = (a) => `
	<tr>
		<td><span class="model">${escapeHtml(a.model)}</span><span class="hint">${escapeHtml(a.provider)}</span></td>
		<td class="num">${formatCount(a.usage.promptTokens)}</td>
		<td class="num">${formatCount(a.usage.completionTokens)}</td>
		<td class="num">${formatCount(a.usage.totalTokens)}</td>
		<td class="num">${formatMs(a.latencyMs)}</td>
		<td class="num">${a.costPriced ? usd(a.costUsd) : "—"}</td>
	</tr>`;

export const renderPreview = (seed) => {
	const t = seed.totals;
	const c = seed.conversations;
	const dayMax = Math.max(1, ...seed.series.map((d) => d.messages));
	const bars = seed.series
		.map(
			(d) =>
				`<div class="bar" style="height:${Math.max(4, Math.round((d.messages / dayMax) * 100))}%" title="${formatCount(d.messages)} messages"></div>`,
		)
		.join("");

	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Askly — Zero-key seeded preview</title>
<style>
	:root { color-scheme: dark; }
	* { box-sizing: border-box; }
	body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background: #0b0b0c; color: #f4f4f5; }
	.wrap { max-width: 1100px; margin: 0 auto; padding: 32px 20px 64px; }
	header { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 24px; }
	h1 { font-size: 22px; margin: 0; letter-spacing: -0.01em; }
	.badge { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; background: #14532d; color: #bbf7d0; padding: 4px 10px; border-radius: 999px; }
	h2 { font-size: 15px; margin: 28px 0 12px; }
	.grid { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); }
	.card { background: #141416; border: 1px solid #262629; border-radius: 14px; padding: 16px; }
	.stat .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #a1a1aa; }
	.stat .value { font-size: 26px; font-weight: 600; margin: 8px 0 4px; font-variant-numeric: tabular-nums; }
	.stat .hint { font-size: 12px; color: #71717a; }
	.chart { display: flex; align-items: flex-end; gap: 4px; height: 120px; padding: 12px; }
	.bar { flex: 1; background: #3f3f46; border-radius: 3px 3px 0 0; min-height: 4px; }
	table { width: 100%; border-collapse: collapse; font-size: 13px; }
	th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #1f1f22; }
	th { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #a1a1aa; }
	td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
	.model { display: block; font-weight: 600; }
	.hint { display: block; font-size: 11px; color: #71717a; }
	.note { color: #a1a1aa; font-size: 12px; margin-top: 24px; line-height: 1.6; }
	.scroll { overflow-x: auto; }
</style>
</head>
<body>
<div class="wrap">
	<header>
		<div>
			<h1>${escapeHtml(seed.organization.name)} · Askly analytics</h1>
			<span class="hint">Zero-key seeded preview — no API keys, no production data</span>
		</div>
		<span class="badge">Demo</span>
	</header>

	<section class="grid">
		${statCard("Conversations", formatCount(c.conversations), "in period")}
		${statCard("Visitor messages", formatCount(c.messages), "inbound questions")}
		${statCard("AI answers", formatCount(c.answers), "replies sent")}
		${statCard("Escalations", formatCount(c.escalations), "handed to human")}
		${statCard("Resolved", formatCount(c.resolutions), "closed in period")}
	</section>

	<h2>Activity</h2>
	<div class="card"><div class="chart">${bars}</div></div>

	<h2>Unit economics</h2>
	<section class="grid">
		${statCard("Avg tokens / answer", formatCount(t.averageTokensPerAnswer), `${formatCount(t.totalTokens)} total`)}
		${statCard("Tokens in / out", `${formatCount(t.promptTokens)} · ${formatCount(t.completionTokens)}`, `${formatCount(t.cachedInputTokens)} cached in`)}
		${statCard("Avg latency", formatMs(t.averageLatencyMs), "prompt → answer saved")}
		${statCard("Cost / answer", usd(t.averageCostPerAnswerUsd), `${usd(t.costUsd)} total · ${t.costPricedAnswers}/${t.answers} priced`)}
	</section>

	<h2>Per answer</h2>
	<div class="card scroll">
	<table>
		<thead><tr><th>Model</th><th class="num">In</th><th class="num">Out</th><th class="num">Total</th><th class="num">Latency</th><th class="num">Cost</th></tr></thead>
		<tbody>${seed.answers.map(answerRow).join("")}</tbody>
	</table>
	</div>

	<h2>Top intents</h2>
	<div class="card scroll">
	<table>
		<thead><tr><th>Intent</th><th class="num">Count</th></tr></thead>
		<tbody>${seed.intents.map((i) => `<tr><td>${escapeHtml(i.label)}</td><td class="num">${formatCount(i.count)}</td></tr>`).join("")}</tbody>
	</table>
	</div>

	<p class="note">
		Seeded sample data rendered locally by <code>pnpm demo</code>. No Clerk, Convex, or AI provider keys are required.
		Token counts come from provider usage; cost is estimated from a static per-model pricing table; latency is prompt-saved → answer-saved.
	</p>
</div>
</body>
</html>`;
};
