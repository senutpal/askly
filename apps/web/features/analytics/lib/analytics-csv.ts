import type { AnalyticsOverview, CsatOverview } from "../types";

type CsvCell = string | number;

const escapeCell = (value: CsvCell) => {
	let text = String(value);
	if (/^[=+\-@]/.test(text)) text = `'${text}`;
	if (text.includes('"') || text.includes(",") || text.includes("\n")) {
		return `"${text.replace(/"/g, '""')}"`;
	}
	return text;
};

const isoDay = (timestamp: number) =>
	new Date(timestamp).toISOString().slice(0, 10);

export const buildAnalyticsCsv = (
	data: AnalyticsOverview,
	csat: CsatOverview | null = null,
) => {
	const rows: CsvCell[][] = [
		["Askly analytics export"],
		["range_days", data.range.days],
		["range_start", isoDay(data.range.start)],
		["range_end", isoDay(data.range.end)],
		[],
		["Summary", "Value"],
		["Conversations", data.totals.conversations],
		["Visitor messages", data.totals.messages],
		["AI answers", data.totals.answers],
		["Escalations", data.totals.escalations],
		["Resolved", data.totals.resolutions],
		[],
		[
			"Daily trends",
			"Conversations",
			"Visitor messages",
			"AI answers",
			"Escalations",
			"Resolved",
		],
		...data.series.map((point) => [
			isoDay(point.day),
			point.conversations,
			point.messages,
			point.answers,
			point.escalations,
			point.resolutions,
		]),
		[],
		["Top intents", "Count"],
		...data.topIntents.map((item) => [item.label, item.count]),
		[],
		["Top documents", "Count"],
		...data.topDocuments.map((item) => [item.label, item.count]),
		[],
		["Feedback", "Value"],
		["Helpful answers", csat?.answerUp ?? 0],
		["Unhelpful answers", csat?.answerDown ?? 0],
		["Handoff ratings", csat?.handoffCount ?? 0],
		["Handoff rating average", csat ? csat.handoffAverage.toFixed(2) : "0.00"],
	];

	return rows.map((row) => row.map(escapeCell).join(",")).join("\n");
};

export const analyticsCsvFilename = (data: AnalyticsOverview) =>
	`askly-analytics-${data.range.days}d-${isoDay(data.range.start)}.csv`;

export const downloadAnalyticsCsv = (
	data: AnalyticsOverview,
	csat: CsatOverview | null = null,
) => {
	const blob = new Blob([buildAnalyticsCsv(data, csat)], {
		type: "text/csv;charset=utf-8;",
	});
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = analyticsCsvFilename(data);
	link.click();
	URL.revokeObjectURL(url);
};
