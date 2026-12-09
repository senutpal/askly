"use client";

import { api } from "@workspace/backend/api";
import type { RuleCardVersion } from "@workspace/backend/types";
import {
	Button,
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@workspace/ui";
import { useMutation, useQuery } from "convex/react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { describeError, logger } from "@/lib/logger";
import {
	emptyRuleCardForm,
	RuleCardForm,
	type RuleCardFormValues,
	splitList,
} from "./rule-card-form";
import { RuleCardHistory } from "./rule-card-history";
import { RuleCardList } from "./rule-card-list";

const toPhrases = (value: string): string[] =>
	value
		.split(/\r?\n/)
		.map((entry) => entry.trim())
		.filter((entry) => entry.length > 0);

const toPayload = (values: RuleCardFormValues) => ({
	title: values.title.trim(),
	matching: {
		phrases: toPhrases(values.phrases),
		keywordsAll: splitList(values.keywordsAll),
		keywordsNone: splitList(values.keywordsNone),
	},
	action:
		values.actionType === "answer"
			? { type: "answer" as const, answer: values.answer.trim() }
			: {
					type: "escalate" as const,
					...(values.reason.trim() ? { reason: values.reason.trim() } : {}),
					...(values.escalateDepartment.trim()
						? { department: values.escalateDepartment.trim() }
						: {}),
				},
	priority: values.priority.trim() === "" ? 0 : Number(values.priority),
	...(values.department.trim() ? { department: values.department.trim() } : {}),
	...(values.source.trim() || values.sourceUrl.trim()
		? {
				provenance: {
					...(values.source.trim() ? { source: values.source.trim() } : {}),
					...(values.sourceUrl.trim()
						? { sourceUrl: values.sourceUrl.trim() }
						: {}),
				},
			}
		: {}),
});

const toUpdatePayload = (values: RuleCardFormValues) => ({
	...toPayload(values),
	department: values.department.trim() ? values.department.trim() : null,
	provenance:
		values.source.trim() || values.sourceUrl.trim()
			? {
					...(values.source.trim() ? { source: values.source.trim() } : {}),
					...(values.sourceUrl.trim()
						? { sourceUrl: values.sourceUrl.trim() }
						: {}),
				}
			: null,
});

const latestDraftValues = (version: RuleCardVersion): RuleCardFormValues => ({
	cardKey: version.cardKey,
	title: version.title,
	phrases: version.matching.phrases.join("\n"),
	keywordsAll: version.matching.keywordsAll.join(", "),
	keywordsNone: version.matching.keywordsNone.join(", "),
	actionType: version.action.type,
	answer: version.action.type === "answer" ? version.action.answer : "",
	reason:
		version.action.type === "escalate" ? (version.action.reason ?? "") : "",
	escalateDepartment:
		version.action.type === "escalate" ? (version.action.department ?? "") : "",
	priority: String(version.priority),
	department: version.department ?? "",
	source: version.provenance?.source ?? "",
	sourceUrl: version.provenance?.sourceUrl ?? "",
});

export const RuleCardsView = () => {
	const cards = useQuery(api.private.ruleCards.list, {});
	const [selectedKey, setSelectedKey] = useState<string | null>(null);
	const [creating, setCreating] = useState(false);
	const [saving, setSaving] = useState(false);
	const savingRef = useRef(false);
	const [restoringVersion, setRestoringVersion] = useState<number | null>(null);

	const selectedCard =
		(cards ?? []).find((card) => card.cardKey === selectedKey) ?? null;
	const history = useQuery(
		api.private.ruleCards.versionHistory,
		selectedCard ? { cardKey: selectedCard.cardKey } : "skip",
	);

	const createDraft = useMutation(api.private.ruleCardEdits.createDraft);
	const updateDraft = useMutation(api.private.ruleCardLifecycle.updateDraft);
	const publish = useMutation(api.private.ruleCardLifecycle.publish);
	const archive = useMutation(api.private.ruleCardLifecycle.archive);
	const restore = useMutation(api.private.ruleCardLifecycle.restore);

	const latestVersion = (history ?? []).at(-1);
	const run = async (label: string, fn: () => Promise<unknown>) => {
		if (savingRef.current) return false;
		savingRef.current = true;
		setSaving(true);
		try {
			await fn();
			toast.success(label);
			return true;
		} catch (error) {
			logger.error("rule card action failed", { error: describeError(error) });
			toast.error(describeError(error));
			return false;
		} finally {
			savingRef.current = false;
			setSaving(false);
		}
	};

	return (
		<div className="min-h-svh w-full bg-canvas text-foreground selection:bg-primary/15 selection:text-foreground">
			<div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
				<div className="space-y-1">
					<h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
						Rule cards
					</h1>
					<p className="max-w-2xl text-sm text-ink-subtle">
						Author deterministic answers for common questions. Every edit
						creates a reviewable version.
					</p>
				</div>

				<RuleCardList
					cards={cards ?? []}
					onCreateNew={() => {
						setCreating(true);
						setSelectedKey(null);
					}}
					onSelect={(key) => {
						setSelectedKey(key);
						setCreating(false);
					}}
					selectedKey={selectedKey}
				/>

				<Card className="border-hairline bg-surface-1 shadow-none">
					<CardHeader className="border-b border-hairline">
						<CardTitle className="text-base font-medium text-foreground">
							{creating ? (
								"Create rule card"
							) : selectedCard ? (
								<span className="flex flex-wrap items-baseline gap-2">
									<span>Edit</span>
									<span className="font-mono text-sm text-ink-muted">
										{selectedCard.cardKey}
									</span>
								</span>
							) : (
								"Authoring"
							)}
						</CardTitle>
					</CardHeader>
					<CardContent className="space-y-5">
						{creating ? (
							<RuleCardForm
								cardKeyLocked={false}
								initial={emptyRuleCardForm()}
								onCancel={() => setCreating(false)}
								onSubmit={(values) =>
									run("Draft created", async () => {
										await createDraft({
											cardKey: values.cardKey.trim(),
											...toPayload(values),
										});
										setCreating(false);
										setSelectedKey(values.cardKey.trim());
									})
								}
								saving={saving}
								submitLabel="Create draft"
							/>
						) : selectedCard && latestVersion ? (
							<>
								<RuleCardForm
									cardKeyLocked
									initial={latestDraftValues(latestVersion)}
									key={selectedCard.cardKey}
									onSubmit={(values) =>
										run("Draft saved", async () => {
											await updateDraft({
												cardKey: selectedCard.cardKey,
												...toUpdatePayload(values),
											});
										})
									}
									saving={saving}
									submitLabel="Save new draft version"
								/>
								<div className="flex flex-wrap gap-2">
									<Button
										className="active:bg-surface-3"
										disabled={saving || latestVersion.status !== "draft"}
										onClick={() =>
											run("Published", async () => {
												await publish({ cardKey: selectedCard.cardKey });
											})
										}
										variant="outline"
									>
										Publish
									</Button>
									<Button
										className="active:bg-surface-3"
										disabled={saving || latestVersion.status === "archived"}
										onClick={() =>
											run("Archived", async () => {
												await archive({ cardKey: selectedCard.cardKey });
											})
										}
										variant="outline"
									>
										Archive
									</Button>
								</div>
							</>
						) : (
							<div className="rounded-lg border border-dashed border-hairline-strong bg-surface-2 px-4 py-8 text-center">
								<p className="text-sm text-ink-subtle">
									Select a rule card to edit it, or create a new one.
								</p>
							</div>
						)}
					</CardContent>
				</Card>

				{selectedCard ? (
					<Card className="border-hairline bg-surface-1 shadow-none">
						<CardHeader className="border-b border-hairline">
							<CardTitle className="text-base font-medium text-foreground">
								Version history
							</CardTitle>
						</CardHeader>
						<CardContent>
							<RuleCardHistory
								onRestore={(versionNumber) =>
									run("Version restored", async () => {
										setRestoringVersion(versionNumber);
										try {
											await restore({
												cardKey: selectedCard.cardKey,
												versionNumber,
											});
										} finally {
											setRestoringVersion(null);
										}
									})
								}
								restoringVersion={restoringVersion}
								saving={saving}
								versions={history ?? []}
							/>
						</CardContent>
					</Card>
				) : null}
			</div>
		</div>
	);
};
