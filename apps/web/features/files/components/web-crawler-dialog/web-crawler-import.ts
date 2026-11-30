import type { Id } from "@workspace/backend/types";

import type { ImportFailure } from "./complete-step";
import { getErrorMessage, type ImportProgress } from "./web-crawler-utils";

type AddSingleResource = (args: {
	jobId: Id<"crawlJobs">;
	resourceId: Id<"crawlResults">;
}) => Promise<{
	resourceId: Id<"crawlResults">;
	success: boolean;
	entryId?: string;
	error?: string;
	url: string;
	title: string;
}>;

type CrawlResource = {
	_id: Id<"crawlResults">;
	url: string;
	title: string;
};

type ImportResourcesArgs = {
	ids: Id<"crawlResults">[];
	resources: CrawlResource[];
	jobId: Id<"crawlJobs">;
	addSingleResource: AddSingleResource;
	onProgress: (progress: ImportProgress) => void;
};

type ImportResourcesResult = {
	failures: ImportFailure[];
	successful: number;
	failed: number;
};

export async function importResources({
	ids,
	resources,
	jobId,
	addSingleResource,
	onProgress,
}: ImportResourcesArgs): Promise<ImportResourcesResult> {
	const resourceMap = new Map(resources.map((r) => [r._id, r]));
	const failures: ImportFailure[] = [];
	let successful = 0;
	let failed = 0;

	let i = 0;
	for (const resourceId of ids) {
		const res = resourceMap.get(resourceId);
		try {
			const result = await addSingleResource({
				jobId,
				resourceId,
			});

			if (result.success) {
				successful++;
			} else {
				failed++;
				failures.push({
					url: result.url || res?.url || "Unknown URL",
					error: result.error || "Failed to import",
					title: result.title || res?.title || "Unknown",
				});
			}
		} catch (error) {
			failed++;
			failures.push({
				url: res?.url || `Resource ${resourceId}`,
				error: getErrorMessage(error, "Failed to import"),
				title: res?.title || "Unknown",
			});
		}

		i++;
		onProgress({
			current: i,
			total: ids.length,
			successful,
			failed,
		});
	}

	return { failures, successful, failed };
}
