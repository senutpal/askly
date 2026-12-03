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
		return <p className="text-sm text-muted-foreground">No versions yet.</p>;
	}
	return (
		<Table>
			<TableHeader>
				<TableRow>
					<TableHead>Version</TableHead>
					<TableHead>State</TableHead>
					<TableHead>Title</TableHead>
					<TableHead>Author</TableHead>
					<TableHead>Created</TableHead>
					<TableHead>Published</TableHead>
					<TableHead>Archived</TableHead>
					<TableHead>Restored from</TableHead>
					<TableHead>Actions</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{versions.map((version) => (
					<TableRow key={version._id}>
						<TableCell>v{version.versionNumber}</TableCell>
						<TableCell>
							<Badge variant="outline">{version.status}</Badge>
						</TableCell>
						<TableCell>{version.title}</TableCell>
						<TableCell>{version.createdBy}</TableCell>
						<TableCell>{formatTime(version.createdAt)}</TableCell>
						<TableCell>
							{version.publishedAt ? formatTime(version.publishedAt) : "—"}
						</TableCell>
						<TableCell>
							{version.archivedAt ? formatTime(version.archivedAt) : "—"}
						</TableCell>
						<TableCell>
							{version.restoredFromVersionNumber
								? `v${version.restoredFromVersionNumber}`
								: "—"}
						</TableCell>
						<TableCell>
							<Button
								size="sm"
								variant="outline"
								disabled={saving || restoringVersion !== null}
								onClick={() => void onRestore(version.versionNumber)}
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
	);
};
