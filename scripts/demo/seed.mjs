const DAY_MS = 24 * 60 * 60 * 1000;

const now = Date.now();

const organization = {
	id: "org_demo_acme",
	name: "Acme University",
	slug: "acme",
};

const documents = [
	{ title: "Admissions Guide 2026", chunks: 18 },
	{ title: "Fee Structure & Payment Schedule", chunks: 9 },
	{ title: "Academic Calendar", chunks: 6 },
	{ title: "Scholarship & Aid Policy", chunks: 11 },
	{ title: "Hostel & Campus Life", chunks: 8 },
];

const intents = [
	{ key: "billing", label: "Billing & payments" },
	{ key: "account", label: "Account access" },
	{ key: "orders", label: "Orders & delivery" },
	{ key: "how_to", label: "How-to & setup" },
	{ key: "general", label: "General questions" },
];

const model = "gemini-3.5-flash-lite";
const provider = "google";
const inputPerMillion = 0.1;
const outputPerMillion = 0.4;

const sampleQuestions = [
	"When is the admission deadline for the 2026 intake?",
	"How do I pay my tuition fee for this semester?",
	"Can I get a scholarship for merit?",
	"What documents are required for enrollment?",
	"Where is the academic calendar published?",
	"How do I reset my student portal password?",
	"What are the hostel fees?",
	"Is there an instalment plan for fees?",
];

const seededAnswers = sampleQuestions.map((prompt, index) => {
	const promptTokens = 480 + ((index * 137) % 420);
	const completionTokens = 90 + ((index * 53) % 160);
	const totalTokens = promptTokens + completionTokens;
	const cachedInputTokens =
		index % 3 === 0 ? Math.round(promptTokens * 0.25) : 0;
	const latencyMs = 620 + ((index * 211) % 1400);
	const billableInput = Math.max(0, promptTokens - cachedInputTokens);
	const costUsd =
		(billableInput / 1_000_000) * inputPerMillion +
		(cachedInputTokens / 1_000_000) * (inputPerMillion / 2) +
		(completionTokens / 1_000_000) * outputPerMillion;
	const createdAt = now - (index + 1) * 47 * 60 * 1000;
	return {
		messageId: `msg_demo_${index + 1}`,
		threadId: `thread_demo_${(index % 4) + 1}`,
		conversationId: `conv_demo_${(index % 4) + 1}`,
		organizationId: organization.id,
		day: createdAt - (createdAt % DAY_MS),
		createdAt,
		model,
		provider,
		prompt,
		usage: {
			promptTokens,
			completionTokens,
			totalTokens,
			reasoningTokens: index % 2 === 0 ? 24 : 0,
			cachedInputTokens,
		},
		latencyMs,
		costUsd: Math.round(costUsd * 1_000_000) / 1_000_000,
		costPriced: true,
	};
});

const totals = seededAnswers.reduce(
	(acc, a) => {
		acc.answers += 1;
		acc.promptTokens += a.usage.promptTokens;
		acc.completionTokens += a.usage.completionTokens;
		acc.totalTokens += a.usage.totalTokens;
		acc.reasoningTokens += a.usage.reasoningTokens;
		acc.cachedInputTokens += a.usage.cachedInputTokens;
		acc.costUsd += a.costUsd;
		acc.costPricedAnswers += 1;
		acc.latencyMsTotal += a.latencyMs;
		acc.latencySamples += 1;
		return acc;
	},
	{
		answers: 0,
		promptTokens: 0,
		completionTokens: 0,
		totalTokens: 0,
		reasoningTokens: 0,
		cachedInputTokens: 0,
		costUsd: 0,
		costPricedAnswers: 0,
		latencyMsTotal: 0,
		latencySamples: 0,
	},
);

totals.costUsd = Math.round(totals.costUsd * 1_000_000) / 1_000_000;

const summary = {
	...totals,
	averageLatencyMs:
		totals.latencySamples > 0
			? Math.round(totals.latencyMsTotal / totals.latencySamples)
			: 0,
	averageTokensPerAnswer:
		totals.answers > 0 ? Math.round(totals.totalTokens / totals.answers) : 0,
	averageCostPerAnswerUsd:
		totals.answers > 0
			? Math.round((totals.costUsd / totals.answers) * 1_000_000) / 1_000_000
			: 0,
};

const conversations = {
	conversations: 148,
	messages: 412,
	answers: seededAnswers.length + 324,
	escalations: 19,
	resolutions: 96,
};

const series = Array.from({ length: 14 }, (_, index) => {
	const day = now - (13 - index) * DAY_MS;
	const base = 4 + ((index * 7) % 9);
	return {
		day,
		conversations: base,
		messages: base * 3,
		answers: base * 2,
		escalations: index % 4 === 0 ? 1 : 0,
		resolutions: Math.max(0, base - 1),
	};
});

const seed = {
	generatedAt: now,
	organization,
	model,
	provider,
	documents,
	intents: intents.map((intent, index) => ({
		...intent,
		count: 96 - index * 11,
	})),
	conversations,
	series,
	answers: seededAnswers,
	totals: summary,
	topDocuments: documents.map((doc, index) => ({
		key: doc.title.toLowerCase(),
		label: doc.title,
		count: 64 - index * 9,
	})),
};

export default seed;
