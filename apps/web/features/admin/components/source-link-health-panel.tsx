"use client";

import { api } from "@workspace/backend/api";
import { Badge } from "@workspace/ui";
import { useQuery } from "convex/react";

const statusVariant = (
	status: string,
): "default" | "secondary" | "destructive" | "outline" => {
	if (status === "ok") return "default";
	if (status === "broken") return "destructive";
	if (status === "no-link") return "outline";
	return "secondary";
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

	return (
		<section className="mt-8 rounded-2xl border border-border bg-card p-5">
			<div className="flex items-center justify-between gap-3">
				<div>
					<h2 className="font-semibold tracking-tight">Source link health</h2>
					<p className="text-xs text-muted-foreground">
						Cited source links checked for reachability. Last verified shows
						when each source was last confirmed.
					</p>
				</div>
				<Badge variant="secondary">{links?.length ?? 0}</Badge>
			</div>
			{!links || links.length === 0 ? (
				<p className="mt-4 text-sm text-muted-foreground">
					No source links checked yet.
				</p>
			) : (
				<ul className="mt-4 flex flex-col gap-2">
					{links
						.slice()
						.sort((a, b) => b.lastCheckedAt - a.lastCheckedAt)
						.map((link) => (
							<li
								key={link._id}
								className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/60 px-3 py-2 text-sm"
							>
								<span className="max-w-[60%] truncate font-medium">
									{link.url}
								</span>
								<span className="flex items-center gap-2">
									<Badge variant={statusVariant(link.status)}>
										{statusLabel(link.status)}
									</Badge>
									{link.httpStatus !== undefined && (
										<span className="text-xs text-muted-foreground">
											HTTP {link.httpStatus}
										</span>
									)}
									<span className="text-xs text-muted-foreground">
										last verified{" "}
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
