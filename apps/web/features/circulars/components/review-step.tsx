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
		<div className="flex items-center justify-between">
			<h2 className="text-xl font-semibold">Review proposed FAQs</h2>
			<Button variant="outline" onClick={onAddFaq}>
				Add FAQ
			</Button>
		</div>

		{truncated && (
			<p role="alert" className="rounded-md bg-amber-500/10 p-3 text-sm">
				Only the first 12,000 characters were used to propose FAQs. Review the
				source text carefully.
			</p>
		)}

		{faqs.length === 0 && (
			<p className="text-sm text-muted-foreground">
				No FAQs proposed. Add one manually before approving.
			</p>
		)}

		{faqs.map((faq) => (
			<FaqCard
				key={faq.id}
				faq={faq}
				onChange={onChangeFaq}
				onRemove={onRemoveFaq}
			/>
		))}

		<div className="flex items-center justify-between gap-4 rounded-md border p-4">
			<div className="space-y-1">
				<Label htmlFor="is-public">Publicly searchable</Label>
				<p className="text-xs text-muted-foreground">
					Allow the public help center to search these FAQs.
				</p>
			</div>
			<Switch checked={isPublic} id="is-public" onCheckedChange={onSetPublic} />
		</div>

		<div className="flex items-center gap-3">
			<Button onClick={onApprove} disabled={!canApprove}>
				Approve {faqs.length}
			</Button>
			<Button variant="outline" onClick={onReset}>
				Start over
			</Button>
		</div>

		{sourceText && (
			<details className="text-sm text-muted-foreground">
				<summary>Extracted source text</summary>
				<pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap rounded-md border p-3 text-xs">
					{sourceText}
				</pre>
			</details>
		)}
	</div>
);
