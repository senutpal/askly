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

const headClass = "h-9 px-3 text-xs font-medium text-ink-subtle";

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
		<div className="flex flex-wrap items-end justify-between gap-3">
			<div className="space-y-1">
				<h2 className="text-lg font-semibold tracking-tight text-foreground">
					Rule cards
				</h2>
				<p className="text-sm text-ink-subtle">
					Deterministic answers grouped by card key.
				</p>
			</div>
			<Button onClick={onCreateNew} size="sm">
				New rule card
			</Button>
		</div>
		{cards.length === 0 ? (
			<div className="rounded-lg border border-dashed border-hairline-strong bg-surface-1 px-4 py-8 text-center">
				<p className="text-sm text-ink-subtle">
					No rule cards yet. Create one to answer a common question.
				</p>
			</div>
		) : (
			<div className="overflow-hidden rounded-lg border border-hairline bg-surface-1">
				<Table>
					<TableHeader className="bg-surface-2">
						<TableRow className="border-hairline hover:bg-transparent">
							<TableHead className={headClass}>Card key</TableHead>
							<TableHead className={headClass}>Title</TableHead>
							<TableHead className={headClass}>State</TableHead>
							<TableHead className={headClass}>Priority</TableHead>
							<TableHead className={headClass}>Department</TableHead>
							<TableHead className={headClass}>Latest</TableHead>
							<TableHead className={headClass}>Published</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{cards.map((card) => (
							<TableRow
								className="border-hairline hover:bg-surface-2 data-[state=selected]:bg-surface-2"
								data-state={
									selectedKey === card.cardKey ? "selected" : undefined
								}
								key={card.ruleCardId}
							>
								<TableCell className="px-3 py-2.5">
									<Button
										className="h-auto px-0 font-mono text-xs"
										onClick={() => onSelect(card.cardKey)}
										variant="link"
									>
										{card.cardKey}
									</Button>
								</TableCell>
								<TableCell className="px-3 py-2.5 text-foreground">
									{card.title}
								</TableCell>
								<TableCell className="px-3 py-2.5">
									<Badge className="capitalize" variant="outline">
										{card.status}
									</Badge>
								</TableCell>
								<TableCell className="px-3 py-2.5 tabular-nums text-ink-muted">
									{card.priority}
								</TableCell>
								<TableCell className="px-3 py-2.5 text-ink-muted">
									{card.department ?? "—"}
								</TableCell>
								<TableCell className="px-3 py-2.5 tabular-nums text-ink-muted">
									v{card.latestVersionNumber}
								</TableCell>
								<TableCell className="px-3 py-2.5 tabular-nums text-ink-muted">
									{card.publishedVersionNumber
										? `v${card.publishedVersionNumber}`
										: "—"}
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</div>
		)}
	</div>
);
