"use client";

import { api } from "@workspace/backend/api";
import { useQuery } from "convex/react";
import { Link2 } from "lucide-react";

const statusText = (status: string): string => {
	if (status === "ok") return "text-success";
	if (status === "broken") return "text-error";
	if (status === "no-link") return "text-ink-subtle";
	return "text-warning";
};

const statusDot = (status: string): string => {
	if (status === "ok") return "bg-success";
	if (status === "broken") return "bg-error";
	if (status === "no-link") return "bg-ink-tertiary";
	return "bg-warning";
};

const statusLabel = (status: string): string => {
	switch (status) {
		case "ok":
			return "Link OK";
		case "broken":
			return "Link broken";
		case "no-link":
			return "No source link";
		default:
			return "Not checked";
	}
};

export const SourceLinkHealthPanel = () => {
	const links = useQuery(api.system.sourceLinkHealth.listForOrganization, {});
	const sorted = (links ?? [])
		.slice()
		.sort((a, b) => b.lastCheckedAt - a.lastCheckedAt);

	return (
		<section className="mt-8 overflow-hidden rounded-lg border border-hairline bg-surface-1">
			<header className="flex flex-wrap items-start justify-between gap-3 px-4 py-4 sm:px-5">
				<div className="flex items-start gap-3">
					<div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-hairline bg-surface-2 text-ink-muted">
						<Link2 className="size-4" strokeWidth={1.5} />
					</div>
					<div className="min-w-0">
						<h2 className="text-base font-medium text-foreground">
							Source link health
						</h2>
						<p className="mt-0.5 max-w-xl text-xs text-ink-subtle">
							Cited source links checked for reachability. Last verified shows
							when each source was last confirmed.
						</p>
					</div>
				</div>
				<span className="rounded-md border border-hairline bg-surface-2 px-2 py-0.5 font-mono text-xs tabular-nums text-ink-muted">
					{links?.length ?? 0}
				</span>
			</header>

			{!links || links.length === 0 ? (
				<p className="border-t border-hairline px-4 py-4 text-sm text-ink-subtle sm:px-5">
					No source links checked yet.
				</p>
			) : (
				<ul className="divide-y divide-hairline border-t border-hairline">
					{sorted.map((link) => (
						<li
							key={link._id}
							className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5 sm:px-5"
						>
							<span
								className="min-w-0 flex-1 truncate font-mono text-xs text-link-accent"
								title={link.url}
							>
								{link.url}
							</span>
							<span className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs">
								<span
									className={`inline-flex items-center gap-1.5 ${statusText(link.status)}`}
								>
									<span
										className={`size-1.5 rounded-full ${statusDot(link.status)}`}
									/>
									{statusLabel(link.status)}
								</span>
								{link.httpStatus !== undefined && (
									<span className="font-mono tabular-nums text-ink-subtle">
										HTTP {link.httpStatus}
									</span>
								)}
								<span className="tabular-nums text-ink-subtle">
									{new Date(link.lastCheckedAt).toLocaleString()}
								</span>
							</span>
						</li>
					))}
				</ul>
			)}
		</section>
	);
};
