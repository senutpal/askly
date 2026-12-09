"use client";

import { Button, Label, Switch } from "@workspace/ui";
import { FaqCard } from "./faq-card";
import type { FaqDraft, FaqField } from "./faq-draft";

type ReviewStepProps = {
	faqs: FaqDraft[];
	truncated: boolean;
	sourceText: string;
	isPublic: boolean;
	canApprove: boolean;
	onAddFaq: () => void;
	onChangeFaq: (id: string, field: FaqField, value: string) => void;
	onRemoveFaq: (id: string) => void;
	onSetPublic: (value: boolean) => void;
	onApprove: () => void;
	onReset: () => void;
};

export const ReviewStep = ({
	faqs,
	truncated,
	sourceText,
	isPublic,
	canApprove,
	onAddFaq,
	onChangeFaq,
	onRemoveFaq,
	onSetPublic,
	onApprove,
	onReset,
}: ReviewStepProps) => (
	<div className="space-y-4">
		<div className="flex flex-wrap items-end justify-between gap-3">
			<div className="space-y-1">
				<h2 className="text-lg font-semibold tracking-tight text-foreground">
					Review proposed FAQs
				</h2>
				<p className="text-sm text-ink-subtle">
					Check each question and answer before approving.
				</p>
			</div>
			<Button
				className="active:bg-surface-3"
				onClick={onAddFaq}
				variant="outline"
			>
				Add FAQ
			</Button>
		</div>

		{truncated && (
			<p
				className="rounded-lg border border-hairline bg-surface-2 p-3 text-sm text-ink-muted"
				role="alert"
			>
				<span className="font-medium text-foreground">
					Source text truncated.
				</span>{" "}
				Only the first 12,000 characters were used to propose FAQs. Review the
				source text carefully.
			</p>
		)}

		{faqs.length === 0 && (
			<div className="rounded-lg border border-dashed border-hairline-strong bg-surface-1 px-4 py-8 text-center">
				<p className="text-sm text-ink-subtle">
					No FAQs were proposed. Add one manually before approving.
				</p>
			</div>
		)}

		{faqs.map((faq) => (
			<FaqCard
				faq={faq}
				key={faq.id}
				onChange={onChangeFaq}
				onRemove={onRemoveFaq}
			/>
		))}

		<div className="flex items-center justify-between gap-4 rounded-lg border border-hairline bg-surface-1 p-4">
			<div className="space-y-1">
				<Label htmlFor="is-public">Publicly searchable</Label>
				<p className="text-xs text-ink-subtle">
					Allow the public help center to search these FAQs.
				</p>
			</div>
			<Switch checked={isPublic} id="is-public" onCheckedChange={onSetPublic} />
		</div>

		<div className="flex flex-wrap items-center gap-3">
			<Button disabled={!canApprove} onClick={onApprove}>
				Approve <span className="tabular-nums">{faqs.length}</span>{" "}
				{faqs.length === 1 ? "FAQ" : "FAQs"}
			</Button>
			<Button
				className="active:bg-surface-3"
				onClick={onReset}
				variant="outline"
			>
				Start over
			</Button>
		</div>

		{sourceText && (
			<details className="rounded-lg border border-hairline bg-surface-1">
				<summary className="cursor-pointer list-none px-4 py-3 text-sm font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
					Extracted source text
				</summary>
				<pre className="max-h-60 overflow-auto whitespace-pre-wrap border-t border-hairline bg-surface-2 p-4 text-xs text-ink-muted">
					{sourceText}
				</pre>
			</details>
		)}
	</div>
);
