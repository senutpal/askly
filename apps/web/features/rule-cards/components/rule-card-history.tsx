"use client";

import type { RuleCardVersion } from "@workspace/backend/types";
import {
	Badge,
	Button,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@workspace/ui";

const formatTime = (value: number) => new Date(value).toLocaleString();
const headClass = "h-9 px-3 text-xs font-medium text-ink-subtle";

export const RuleCardHistory = ({
	versions,
	onRestore,
	restoringVersion,
	saving,
}: {
	versions: RuleCardVersion[];
	onRestore: (versionNumber: number) => Promise<boolean>;
	restoringVersion: number | null;
	saving: boolean;
}) => {
	if (versions.length === 0) {
		return (
			<div className="rounded-lg border border-dashed border-hairline-strong bg-surface-1 px-4 py-8 text-center">
				<p className="text-sm text-ink-subtle">
					No versions yet. Saving a draft adds the first version.
				</p>
			</div>
		);
	}
	return (
		<div className="overflow-hidden rounded-lg border border-hairline bg-surface-1">
			<Table>
				<TableHeader className="bg-surface-2">
					<TableRow className="border-hairline hover:bg-transparent">
						<TableHead className={headClass}>Version</TableHead>
						<TableHead className={headClass}>State</TableHead>
						<TableHead className={headClass}>Title</TableHead>
						<TableHead className={headClass}>Author</TableHead>
						<TableHead className={headClass}>Created</TableHead>
						<TableHead className={headClass}>Published</TableHead>
						<TableHead className={headClass}>Archived</TableHead>
						<TableHead className={headClass}>Restored from</TableHead>
						<TableHead className={headClass}>Actions</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{versions.map((version) => (
						<TableRow
							className="border-hairline hover:bg-surface-2"
							key={version._id}
						>
							<TableCell className="px-3 py-2.5 font-medium tabular-nums text-foreground">
								v{version.versionNumber}
							</TableCell>
							<TableCell className="px-3 py-2.5">
								<Badge className="capitalize" variant="outline">
									{version.status}
								</Badge>
							</TableCell>
							<TableCell className="px-3 py-2.5 text-foreground">
								{version.title}
							</TableCell>
							<TableCell className="px-3 py-2.5 text-ink-muted">
								{version.createdBy}
							</TableCell>
							<TableCell className="px-3 py-2.5 tabular-nums text-ink-muted">
								{formatTime(version.createdAt)}
							</TableCell>
							<TableCell className="px-3 py-2.5 tabular-nums text-ink-muted">
								{version.publishedAt ? formatTime(version.publishedAt) : "—"}
							</TableCell>
							<TableCell className="px-3 py-2.5 tabular-nums text-ink-muted">
								{version.archivedAt ? formatTime(version.archivedAt) : "—"}
							</TableCell>
							<TableCell className="px-3 py-2.5 tabular-nums text-ink-muted">
								{version.restoredFromVersionNumber
									? `v${version.restoredFromVersionNumber}`
									: "—"}
							</TableCell>
							<TableCell className="px-3 py-2.5">
								<Button
									className="active:bg-surface-3"
									disabled={saving || restoringVersion !== null}
									onClick={() => void onRestore(version.versionNumber)}
									size="sm"
									variant="outline"
								>
									{restoringVersion === version.versionNumber
										? "Restoring…"
										: "Restore"}
								</Button>
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</div>
	);
};
