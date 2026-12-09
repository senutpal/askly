const escapeHtml = (value) =>
	String(value)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");

const usd = (value) =>
	value >= 1 ? `$${value.toFixed(2)}` : `$${value.toFixed(4)}`;

const formatCount = (value) => new Intl.NumberFormat("en-US").format(value);

const formatPct = (value) => `${(value * 100).toFixed(1)}%`;

const formatMs = (ms) => {
	if (ms <= 0) return "—";
	if (ms < 1000) return `${Math.round(ms)} ms`;
	return `${(ms / 1000).toFixed(2)} s`;
};

const formatDay = (day) =>
	new Date(day).toLocaleDateString("en-US", { month: "short", day: "numeric" });

const formatDate = (time) =>
	new Date(time).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	});

const stripCell = (label, value, hint) => `
	<div class="strip-cell">
		<span class="micro">${escapeHtml(label)}</span>
		<strong class="strip-value">${escapeHtml(value)}</strong>
		<span class="strip-hint">${escapeHtml(hint)}</span>
	</div>`;

const meterRow = (label, value, max, meta) => `
	<div class="meter-row">
		<div class="meter-top">
			<span class="meter-label">${escapeHtml(label)}</span>
			<span class="meter-meta">${escapeHtml(meta)}</span>
		</div>
		<div class="meter-track"><span class="meter-fill" style="width:${Math.max(4, Math.round((value / max) * 100))}%"></span></div>
	</div>`;

const answerRow = (a, index, seed) => {
	const doc = seed.documents[index % seed.documents.length];
	const chunk = 1 + (index % Math.max(1, doc.chunks));
	return `
	<tr>
		<td class="cell-prompt">
			<span class="prompt" title="${escapeHtml(a.prompt)}">${escapeHtml(a.prompt)}</span>
			<span class="sub">${escapeHtml(a.model)} · ${escapeHtml(a.provider)} · ${escapeHtml(a.conversationId)}</span>
		</td>
		<td>
			<span class="cite"><span class="cite-dot"></span>${escapeHtml(doc.title)}<span class="cite-ref">§${chunk}</span></span>
		</td>
		<td class="num">${formatCount(a.usage.promptTokens)}</td>
		<td class="num">${formatCount(a.usage.completionTokens)}</td>
		<td class="num num-strong">${formatCount(a.usage.totalTokens)}</td>
		<td class="num">${formatMs(a.latencyMs)}</td>
		<td class="num">${a.costPriced ? usd(a.costUsd) : "—"}</td>
	</tr>`;
};

export const renderPreview = (seed) => {
	const t = seed.totals;
	const c = seed.conversations;
	const org = seed.organization;
	const documents = seed.documents;
	const chunkTotal = documents.reduce((sum, doc) => sum + doc.chunks, 0);
	const resolutionRate =
		c.resolutions + c.escalations > 0
			? c.resolutions / (c.resolutions + c.escalations)
			: 0;
	const refusalRate = c.answers > 0 ? c.escalations / c.answers : 0;
	const avgMessages = c.conversations > 0 ? c.messages / c.conversations : 0;
	const seriesMax = Math.max(1, ...seed.series.map((day) => day.messages));
	const intentMax = Math.max(1, ...seed.intents.map((intent) => intent.count));
	const firstDay = seed.series[0]?.day ?? seed.generatedAt;
	const lastDay = seed.series[seed.series.length - 1]?.day ?? seed.generatedAt;

	const bars = seed.series
		.map((day) => {
			const height = Math.max(6, Math.round((day.messages / seriesMax) * 100));
			const answers = Math.max(
				4,
				Math.round((day.answers / Math.max(1, day.messages)) * height),
			);
			return `<div class="bar" style="--h:${height}%;--a:${answers}%" title="${formatCount(day.messages)} messages · ${formatCount(day.answers)} answers"><span class="bar-answers"></span></div>`;
		})
		.join("");

	const documentsList = seed.topDocuments
		.map(
			(doc) => `
		<li class="doc">
			<span class="doc-index">${escapeHtml(doc.label.slice(0, 2).toUpperCase())}</span>
			<span class="doc-body">
				<span class="doc-title">${escapeHtml(doc.label)}</span>
				<span class="doc-meta">${formatCount(doc.count)} retrievals</span>
			</span>
			<span class="doc-chunks">${documents.find((entry) => entry.title === doc.label)?.chunks ?? 0} chunks</span>
		</li>`,
		)
		.join("");

	const intentsList = seed.intents
		.map((intent) =>
			meterRow(
				intent.label,
				intent.count,
				intentMax,
				`${formatCount(intent.count)} · ${formatPct(
					intent.count /
						Math.max(
							1,
							seed.intents.reduce((sum, item) => sum + item.count, 0),
						),
				)}`,
			),
		)
		.join("");

	const economics = [
		["Avg tokens / answer", formatCount(t.averageTokensPerAnswer)],
		["Prompt tokens", formatCount(t.promptTokens)],
		["Completion tokens", formatCount(t.completionTokens)],
		["Cached input", formatCount(t.cachedInputTokens)],
		["Reasoning tokens", formatCount(t.reasoningTokens)],
		["Avg latency", formatMs(t.averageLatencyMs)],
		["Cost / answer", usd(t.averageCostPerAnswerUsd)],
		["Total cost", usd(t.costUsd)],
	]
		.map(
			([label, value]) =>
				`<div class="econ-item"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`,
		)
		.join("");

	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="dark" />
<title>Askly · Seeded workspace preview</title>
<style>
	:root {
		color-scheme: dark;
		--canvas: #010102;
		--surface-1: #0f1011;
		--surface-2: #141516;
		--surface-3: #18191a;
		--hairline: #23252a;
		--hairline-strong: #34343a;
		--ink: #f7f8f8;
		--ink-muted: #d0d6e0;
		--ink-subtle: #8a8f98;
		--ink-tertiary: #62666d;
		--accent: #5e6ad2;
		--accent-soft: #828fff;
		--success: #27a644;
		--sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, system-ui, sans-serif;
		--mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
	}
	* { box-sizing: border-box; }
	html { color-scheme: dark; }
	body {
		margin: 0;
		background: var(--canvas);
		color: var(--ink);
		font-family: var(--sans);
		font-size: 14px;
		-webkit-font-smoothing: antialiased;
	}
	body::before {
		content: "";
		position: fixed;
		inset: 0;
		pointer-events: none;
		background:
			radial-gradient(60rem 32rem at 10% -12%, rgba(94, 106, 210, 0.13), transparent 62%),
			radial-gradient(40rem 24rem at 96% 4%, rgba(39, 166, 68, 0.06), transparent 58%);
	}
	.page { position: relative; max-width: 1240px; margin: 0 auto; padding: 28px 28px 72px; }
	.masthead {
		display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
		gap: 16px; padding-bottom: 22px; border-bottom: 1px solid var(--hairline);
	}
	.mast-left { display: flex; align-items: center; gap: 10px; }
	.mark {
		display: grid; place-items: center; width: 26px; height: 26px;
		border: 1px solid var(--hairline-strong); border-radius: 8px;
		background: var(--surface-1); color: var(--accent-soft);
		font-family: var(--mono); font-size: 13px; font-weight: 600;
	}
	.wordmark { font-weight: 600; letter-spacing: -0.01em; }
	.slash { color: var(--ink-tertiary); }
	.crumb { color: var(--ink-subtle); font-size: 12px; }
	.mast-right { display: flex; align-items: center; gap: 10px; }
	.badge {
		display: inline-flex; align-items: center; gap: 7px; height: 26px; padding: 0 10px;
		border: 1px solid rgba(39, 166, 68, 0.28); border-radius: 999px;
		background: rgba(39, 166, 68, 0.08); color: #9dd4a9;
		font-family: var(--mono); font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase;
	}
	.badge::before { content: ""; width: 5px; height: 5px; border-radius: 50%; background: var(--success); }
	.mast-meta { color: var(--ink-subtle); font-family: var(--mono); font-size: 11px; }
	.hero {
		display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end;
		gap: 40px; padding: 60px 0 44px; border-bottom: 1px solid var(--hairline);
	}
	.kicker {
		margin: 0 0 16px; color: var(--accent-soft);
		font-family: var(--mono); font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase;
	}
	h1 { margin: 0; max-width: 16ch; font-size: clamp(40px, 6.2vw, 72px); line-height: 0.98; letter-spacing: -0.04em; font-weight: 600; }
	h1 em { color: var(--ink-subtle); font-style: normal; }
	.hero-lede { max-width: 56ch; margin: 20px 0 0; color: var(--ink-muted); font-size: 15px; line-height: 1.65; }
	.chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 26px; }
	.chip {
		display: inline-flex; align-items: center; height: 26px; padding: 0 10px;
		border: 1px solid var(--hairline); border-radius: 7px;
		background: var(--surface-1); color: var(--ink-subtle);
		font-family: var(--mono); font-size: 10px; letter-spacing: 0.02em;
	}
	.chip.accent { border-color: rgba(94, 106, 210, 0.35); color: var(--accent-soft); }
	.hero-figure { text-align: right; padding-bottom: 6px; }
	.figure-label, .micro {
		display: block; color: var(--ink-subtle);
		font-family: var(--mono); font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase;
	}
	.figure {
		display: block; margin: 10px 0 8px;
		font-family: var(--mono); font-size: clamp(56px, 9vw, 104px); font-weight: 500;
		line-height: 0.9; letter-spacing: -0.06em; font-variant-numeric: tabular-nums;
	}
	.figure-hint { color: var(--ink-subtle); font-family: var(--mono); font-size: 11px; }
	.strip {
		display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
		border-bottom: 1px solid var(--hairline);
	}
	.strip-cell { padding: 22px 24px; border-right: 1px solid var(--hairline); }
	.strip-cell:first-child { padding-left: 0; }
	.strip-cell:last-child { border-right: 0; padding-right: 0; }
	.strip-value {
		display: block; margin: 10px 0 4px;
		font-family: var(--mono); font-size: 26px; font-weight: 500;
		letter-spacing: -0.03em; font-variant-numeric: tabular-nums;
	}
	.strip-hint { color: var(--ink-subtle); font-size: 11px; }
	.columns { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: 20px; margin-top: 20px; }
	.columns.lower { grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr); }
	.rail { display: grid; gap: 20px; align-content: start; }
	.panel {
		border: 1px solid var(--hairline); border-radius: 14px; background: var(--surface-1);
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
		overflow: hidden;
	}
	.panel-head {
		display: flex; align-items: center; gap: 12px;
		padding: 15px 18px; border-bottom: 1px solid var(--hairline);
	}
	.panel-head h2 { margin: 0; font-size: 13px; font-weight: 600; letter-spacing: 0.01em; }
	.index { color: var(--ink-tertiary); font-family: var(--mono); font-size: 10px; letter-spacing: 0.08em; }
	.panel-meta { margin-left: auto; color: var(--ink-subtle); font-family: var(--mono); font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; }
	.chart { padding: 22px 18px 16px; }
	.chart-bars { display: flex; align-items: flex-end; gap: 7px; height: 190px; }
	.bar {
		position: relative; flex: 1; height: var(--h); min-height: 6px;
		border-radius: 4px 4px 2px 2px;
		background: linear-gradient(180deg, var(--hairline-strong), var(--hairline));
		overflow: hidden;
		transition: filter 180ms ease;
	}
	.bar:hover { filter: brightness(1.25); }
	.bar-answers {
		position: absolute; inset: auto 0 0 0; height: var(--a);
		border-radius: 2px 2px 0 0;
		background: linear-gradient(180deg, var(--accent-soft), var(--accent));
	}
	.chart-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-top: 14px; }
	.chart-axis { display: flex; gap: 10px; color: var(--ink-subtle); font-family: var(--mono); font-size: 10px; }
	.legend { display: flex; gap: 16px; color: var(--ink-subtle); font-size: 11px; }
	.legend span { display: inline-flex; align-items: center; gap: 7px; }
	.swatch { width: 8px; height: 8px; border-radius: 2px; background: var(--accent); }
	.swatch.muted { background: var(--hairline-strong); }
	.gauge-wrap { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 22px; align-items: center; padding: 22px 18px; }
	.gauge {
		display: grid; place-items: center; width: 116px; height: 116px; border-radius: 50%;
		background: conic-gradient(var(--success) var(--pct), var(--hairline) 0);
	}
	.gauge-inner {
		display: grid; place-content: center; gap: 2px; width: 88px; height: 88px;
		border-radius: 50%; background: var(--surface-1); text-align: center;
	}
	.gauge-inner strong { font-family: var(--mono); font-size: 21px; font-weight: 500; letter-spacing: -0.03em; }
	.gauge-inner span { color: var(--ink-subtle); font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; }
	.facts { display: grid; gap: 10px; margin: 0; }
	.fact { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding-bottom: 9px; border-bottom: 1px solid var(--hairline); }
	.fact:last-child { padding-bottom: 0; border-bottom: 0; }
	.fact dt { color: var(--ink-subtle); font-size: 12px; }
	.fact dd { margin: 0; font-family: var(--mono); font-size: 13px; font-variant-numeric: tabular-nums; }
	.fact dd.accent { color: var(--accent-soft); }
	.fact dd.success { color: #9dd4a9; }
	.panel-foot {
		margin: 0; padding: 0 18px 16px; color: var(--ink-subtle);
		font-size: 10px; line-height: 1.6;
	}
	.doc-list { list-style: none; margin: 0; padding: 6px 18px 10px; }
	.doc { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--hairline); }
	.doc:last-child { border-bottom: 0; }
	.doc-index {
		display: grid; place-items: center; flex: none; width: 28px; height: 28px;
		border: 1px solid var(--hairline); border-radius: 7px; background: var(--surface-2);
		color: var(--ink-subtle); font-family: var(--mono); font-size: 9px; letter-spacing: 0.04em;
	}
	.doc-body { min-width: 0; flex: 1; }
	.doc-title { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }
	.doc-meta { display: block; margin-top: 2px; color: var(--ink-subtle); font-family: var(--mono); font-size: 10px; }
	.doc-chunks { flex: none; color: var(--ink-tertiary); font-family: var(--mono); font-size: 10px; }
	.meters { display: grid; gap: 16px; padding: 20px 18px; }
	.meter-top { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 8px; }
	.meter-label { color: var(--ink-muted); font-size: 12px; }
	.meter-meta { color: var(--ink-subtle); font-family: var(--mono); font-size: 10px; font-variant-numeric: tabular-nums; }
	.meter-track { height: 5px; border-radius: 999px; background: var(--surface-2); overflow: hidden; }
	.meter-fill { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, var(--accent), var(--accent-soft)); }
	.econ { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0; padding: 4px 18px 18px; }
	.econ-item { padding: 14px 0; border-bottom: 1px solid var(--hairline); }
	.econ-item:nth-last-child(-n + 2) { border-bottom: 0; padding-bottom: 4px; }
	.econ-item:nth-child(odd) { padding-right: 16px; }
	.econ-item:nth-child(even) { padding-left: 16px; border-left: 1px solid var(--hairline); }
	.econ-item dt { color: var(--ink-subtle); font-size: 11px; }
	.econ-item dd { margin: 6px 0 0; font-family: var(--mono); font-size: 16px; font-variant-numeric: tabular-nums; letter-spacing: -0.01em; }
	.table-panel { margin-top: 20px; }
	.table-scroll { overflow-x: auto; }
	table { width: 100%; border-collapse: collapse; font-size: 12px; }
	thead th {
		padding: 11px 14px; border-bottom: 1px solid var(--hairline);
		color: var(--ink-subtle); font-family: var(--mono); font-size: 9px;
		font-weight: 500; letter-spacing: 0.1em; text-transform: uppercase; text-align: left; white-space: nowrap;
	}
	thead th.num, td.num { text-align: right; }
	tbody td { padding: 13px 14px; border-bottom: 1px solid var(--hairline); vertical-align: middle; }
	tbody tr:last-child td { border-bottom: 0; }
	tbody tr:hover td { background: rgba(255, 255, 255, 0.015); }
	.cell-prompt { min-width: 280px; max-width: 420px; }
	.prompt { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ink-muted); }
	.sub { display: block; margin-top: 4px; color: var(--ink-subtle); font-family: var(--mono); font-size: 10px; }
	.cite {
		display: inline-flex; align-items: center; gap: 7px; max-width: 230px;
		padding: 5px 8px; border: 1px solid var(--hairline); border-radius: 6px;
		background: var(--surface-2); color: var(--ink-subtle);
		font-family: var(--mono); font-size: 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
	}
	.cite-dot { flex: none; width: 5px; height: 5px; border-radius: 50%; background: var(--accent); }
	.cite-ref { color: var(--ink-tertiary); }
	td.num { font-family: var(--mono); font-variant-numeric: tabular-nums; color: var(--ink-muted); white-space: nowrap; }
	td.num-strong { color: var(--ink); }
	tfoot td {
		padding: 12px 14px; border-top: 1px solid var(--hairline-strong);
		color: var(--ink-subtle); font-family: var(--mono); font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em;
	}
	tfoot td.num { color: var(--ink-muted); text-transform: none; letter-spacing: 0; font-size: 11px; }
	.note {
		display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px;
		margin-top: 28px; padding-top: 20px; border-top: 1px solid var(--hairline);
		color: var(--ink-subtle); font-size: 11px; line-height: 1.6;
	}
	.note code { font-family: var(--mono); color: var(--ink-muted); font-size: 10px; }
	@media (max-width: 980px) {
		.columns, .columns.lower { grid-template-columns: minmax(0, 1fr); }
		.hero { grid-template-columns: minmax(0, 1fr); }
		.hero-figure { text-align: left; }
		.strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
		.strip-cell:nth-child(2n) { border-right: 0; }
		.strip-cell { padding: 18px; }
		.strip-cell:first-child { padding-left: 18px; }
		.strip-cell:last-child { padding-right: 18px; }
	}
	@media (max-width: 640px) {
		.page { padding: 20px 18px 56px; }
		.strip { grid-template-columns: minmax(0, 1fr); }
		.strip-cell { border-right: 0; }
		.econ { grid-template-columns: minmax(0, 1fr); }
		.econ-item:nth-child(even) { padding-left: 0; border-left: 0; }
		.gauge-wrap { grid-template-columns: minmax(0, 1fr); justify-items: start; }
	}
</style>
</head>
<body>
<div class="page">
	<header class="masthead">
		<div class="mast-left">
			<span class="mark">A</span>
			<span class="wordmark">Askly</span>
			<span class="slash">/</span>
			<span class="crumb">Seeded workspace preview</span>
		</div>
		<div class="mast-right">
			<span class="badge">Zero-key</span>
			<span class="mast-meta">${escapeHtml(formatDate(seed.generatedAt))}</span>
		</div>
	</header>

	<section class="hero">
		<div>
			<p class="kicker">Support intelligence · ${escapeHtml(org.slug)}</p>
			<h1>${escapeHtml(org.name)} <em>support, read quietly.</em></h1>
			<p class="hero-lede">
				What visitors asked, what the agent answered, and where a human had to step in.
				Every figure below is rendered locally from seeded sample data, with no keys and no production traffic.
			</p>
			<div class="chips">
				<span class="chip accent">${escapeHtml(seed.model)}</span>
				<span class="chip">${escapeHtml(seed.provider)}</span>
				<span class="chip">${formatCount(documents.length)} documents</span>
				<span class="chip">${formatCount(chunkTotal)} chunks indexed</span>
			</div>
		</div>
		<div class="hero-figure">
			<span class="figure-label">Conversations</span>
			<strong class="figure">${formatCount(c.conversations)}</strong>
			<span class="figure-hint">${formatCount(c.messages)} messages · ${avgMessages.toFixed(1)} per conversation</span>
		</div>
	</section>

	<section class="strip">
		${stripCell("Visitor messages", formatCount(c.messages), "inbound questions")}
		${stripCell("AI answers", formatCount(c.answers), "grounded replies sent")}
		${stripCell("Escalations", formatCount(c.escalations), "handed to a human")}
		${stripCell("Resolved", formatCount(c.resolutions), "closed in period")}
	</section>

	<div class="columns">
		<section class="panel">
			<header class="panel-head">
				<span class="index">01</span>
				<h2>Activity</h2>
				<span class="panel-meta">Last ${seed.series.length} days</span>
			</header>
			<div class="chart">
				<div class="chart-bars">${bars}</div>
				<div class="chart-foot">
					<div class="chart-axis"><span>${escapeHtml(formatDay(firstDay))}</span><span>${escapeHtml(formatDay(lastDay))}</span></div>
					<div class="legend">
						<span><i class="swatch"></i> answers</span>
						<span><i class="swatch muted"></i> other messages</span>
					</div>
				</div>
			</div>
		</section>

		<aside class="rail">
			<section class="panel">
				<header class="panel-head">
					<span class="index">02</span>
					<h2>Answer quality</h2>
					<span class="panel-meta">Period</span>
				</header>
				<div class="gauge-wrap">
					<div class="gauge" style="--pct:${Math.round(resolutionRate * 100)}%">
						<div class="gauge-inner">
							<strong>${formatPct(resolutionRate)}</strong>
							<span>resolved</span>
						</div>
					</div>
					<dl class="facts">
						<div class="fact"><dt>Refusal rate</dt><dd class="accent">${formatPct(refusalRate)}</dd></div>
						<div class="fact"><dt>Grounded answers</dt><dd class="success">${formatCount(c.answers - c.escalations)}</dd></div>
						<div class="fact"><dt>Escalated</dt><dd>${formatCount(c.escalations)}</dd></div>
						<div class="fact"><dt>Resolved</dt><dd>${formatCount(c.resolutions)}</dd></div>
					</dl>
				</div>
				<p class="panel-foot">Refusal rate counts answers the agent declined before handing off to a human. Resolution rate is resolved over resolved plus escalated.</p>
			</section>

			<section class="panel">
				<header class="panel-head">
					<span class="index">03</span>
					<h2>Grounding</h2>
					<span class="panel-meta">Top sources</span>
				</header>
				<ul class="doc-list">${documentsList}</ul>
			</section>
		</aside>
	</div>

	<div class="columns lower">
		<section class="panel">
			<header class="panel-head">
				<span class="index">04</span>
				<h2>Intents</h2>
				<span class="panel-meta">Distribution</span>
			</header>
			<div class="meters">${intentsList}</div>
		</section>

		<section class="panel">
			<header class="panel-head">
				<span class="index">05</span>
				<h2>Unit economics</h2>
				<span class="panel-meta">Tokens · cost · latency</span>
			</header>
			<dl class="econ">${economics}</dl>
		</section>
	</div>

	<section class="panel table-panel">
		<header class="panel-head">
			<span class="index">06</span>
			<h2>Per answer</h2>
			<span class="panel-meta">${formatCount(seed.answers.length)} sampled · ${formatCount(t.costPricedAnswers)} priced</span>
		</header>
		<div class="table-scroll">
			<table>
				<thead>
					<tr>
						<th>Question</th>
						<th>Grounded in</th>
						<th class="num">In</th>
						<th class="num">Out</th>
						<th class="num">Total</th>
						<th class="num">Latency</th>
						<th class="num">Cost</th>
					</tr>
				</thead>
				<tbody>${seed.answers.map((answer, index) => answerRow(answer, index, seed)).join("")}</tbody>
				<tfoot>
					<tr>
						<td colspan="2">${formatCount(seed.answers.length)} answers · ${formatCount(t.cachedInputTokens)} cached input tokens</td>
						<td class="num">${formatCount(t.promptTokens)}</td>
						<td class="num">${formatCount(t.completionTokens)}</td>
						<td class="num">${formatCount(t.totalTokens)}</td>
						<td class="num">${formatMs(t.averageLatencyMs)} avg</td>
						<td class="num">${usd(t.costUsd)}</td>
					</tr>
				</tfoot>
			</table>
		</div>
	</section>

	<footer class="note">
		<span>Seeded sample data rendered locally by <code>pnpm demo</code>. No Clerk, Convex or AI provider keys required.</span>
		<span>Token counts from provider usage · cost from a static pricing table · latency prompt-saved to answer-saved.</span>
	</footer>
</div>
</body>
</html>`;
};
