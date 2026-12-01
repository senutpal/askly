"use client";

import { api } from "@workspace/backend/api";
import { useQuery } from "convex-helpers/react/cache/hooks";

import { OverviewConversations } from "./overview-conversations";
import { OverviewFaqGaps } from "./overview-faq-gaps";
import { OverviewHeader } from "./overview-header";
import { OverviewKnowledge } from "./overview-knowledge";
import { OverviewQuickActions } from "./overview-quick-actions";
import { OverviewRevisions } from "./overview-revisions";
import { OverviewStats } from "./overview-stats";

export const OverviewView = () => {
	const conversations = useQuery(api.private.conversations.getMany, {
		paginationOpts: { numItems: 5, cursor: null },
	});
	const conversationStats = useQuery(api.private.conversations.getStats);
	const faqGapDigest = useQuery(api.private.faqGaps.getLatestDigest);
	const documentRevisions = useQuery(api.private.documentRevisions.listLatest);
	const files = useQuery(api.private.files.list, {
		paginationOpts: { numItems: 3, cursor: null },
	});
	const vapiPlugin = useQuery(api.private.plugins.getOne, { service: "vapi" });
	const widgetSettings = useQuery(api.private.widgetSettings.getOne);

	const stats = conversationStats ?? {
		unresolved: 0,
		escalated: 0,
		resolved: 0,
		total: 0,
		approximate: false,
	};

	const efficiency =
		stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : 0;
	const approximateSuffix = stats.approximate ? "+" : "";

	return (
		<div className="min-h-screen w-full bg-background dark:bg-neutral-900 text-foreground selection:bg-primary/10 selection:text-primary">
			<div className="mx-auto max-w-[1400px] p-6 sm:p-8 lg:p-12">
				<OverviewHeader />

				<div className="grid gap-6 md:grid-cols-12 lg:gap-8">
					<OverviewStats
						approximateSuffix={approximateSuffix}
						efficiency={efficiency}
						isLoading={conversationStats === undefined}
						stats={stats}
					/>

					<div className="flex flex-col gap-6 md:col-span-12 lg:col-span-8">
						<OverviewConversations conversations={conversations} />
						<OverviewFaqGaps digest={faqGapDigest} />
						<OverviewRevisions revisions={documentRevisions} />
						<OverviewKnowledge files={files} />
					</div>

					<OverviewQuickActions
						hasVapiPlugin={!!vapiPlugin}
						hasWidgetSettings={!!widgetSettings}
					/>
				</div>
			</div>
		</div>
	);
};
