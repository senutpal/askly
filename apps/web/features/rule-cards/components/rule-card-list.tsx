"use client";

import type { RuleCardSummary } from "@workspace/backend/types";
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

export const RuleCardList = ({
	cards,
	selectedKey,
	onSelect,
	onCreateNew,
}: {
	cards: RuleCardSummary[];
	selectedKey: string | null;
	onSelect: (cardKey: string) => void;
	onCreateNew: () => void;
}) => (
	<div className="space-y-3">
		<div className="flex items-center justify-between">
			<h2 className="text-lg font-semibold">Rule cards</h2>
			<Button size="sm" onClick={onCreateNew}>
				New rule card
			</Button>
		</div>
		{cards.length === 0 ? (
			<p className="text-sm text-muted-foreground">No rule cards yet.</p>
		) : (
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Card key</TableHead>
						<TableHead>Title</TableHead>
						<TableHead>State</TableHead>
						<TableHead>Priority</TableHead>
						<TableHead>Department</TableHead>
						<TableHead>Latest</TableHead>
						<TableHead>Published</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{cards.map((card) => (
						<TableRow
							key={card.ruleCardId}
							data-state={selectedKey === card.cardKey ? "selected" : undefined}
						>
							<TableCell>
								<Button
									variant="link"
									className="px-0"
									onClick={() => onSelect(card.cardKey)}
								>
									{card.cardKey}
								</Button>
							</TableCell>
							<TableCell>{card.title}</TableCell>
							<TableCell>
								<Badge variant="outline">{card.status}</Badge>
							</TableCell>
							<TableCell>{card.priority}</TableCell>
							<TableCell>{card.department ?? "—"}</TableCell>
							<TableCell>v{card.latestVersionNumber}</TableCell>
							<TableCell>
								{card.publishedVersionNumber
									? `v${card.publishedVersionNumber}`
									: "—"}
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		)}
	</div>
);
