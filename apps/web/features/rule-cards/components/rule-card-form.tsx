"use client";

import {
	Button,
	Input,
	Label,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
	Textarea,
} from "@workspace/ui";
import { useEffect, useRef, useState } from "react";

export type RuleCardFormValues = {
	cardKey: string;
	title: string;
	phrases: string;
	keywordsAll: string;
	keywordsNone: string;
	actionType: "answer" | "escalate";
	answer: string;
	reason: string;
	escalateDepartment: string;
	priority: string;
	department: string;
	source: string;
	sourceUrl: string;
};

export const emptyRuleCardForm = (): RuleCardFormValues => ({
	cardKey: "",
	title: "",
	phrases: "",
	keywordsAll: "",
	keywordsNone: "",
	actionType: "answer",
	answer: "",
	reason: "",
	escalateDepartment: "",
	priority: "0",
	department: "",
	source: "",
	sourceUrl: "",
});

export function splitList(value: string): string[] {
	return value
		.split(/[\n,]/)
		.map((entry) => entry.trim())
		.filter((entry) => entry.length > 0);
}

export const RuleCardForm = ({
	initial,
	cardKeyLocked,
	submitLabel,
	onSubmit,
	onCancel,
	saving,
}: {
	initial: RuleCardFormValues;
	cardKeyLocked: boolean;
	submitLabel: string;
	onSubmit: (values: RuleCardFormValues) => Promise<boolean>;
	onCancel?: () => void;
	saving: boolean;
}) => {
	const [values, setValues] = useState<RuleCardFormValues>(initial);
	const [dirty, setDirty] = useState(false);
	const [conflict, setConflict] = useState(false);
	const editRevision = useRef(0);
	const [appliedInitial, setAppliedInitial] = useState(JSON.stringify(initial));
	const initialSignature = JSON.stringify(initial);
	const set = (key: keyof RuleCardFormValues, value: string) => {
		editRevision.current += 1;
		setValues((prev) => ({ ...prev, [key]: value }));
		setDirty(true);
	};

	useEffect(() => {
		if (initialSignature === appliedInitial) return;
		if (dirty) {
			setConflict(true);
			return;
		}
		setValues(initial);
		setAppliedInitial(initialSignature);
		setConflict(false);
	}, [initialSignature, appliedInitial, dirty, initial]);

	return (
		<form
			className="space-y-5"
			onSubmit={async (event) => {
				event.preventDefault();
				const submittedRevision = editRevision.current;
				const result = await onSubmit(values);
				if (result !== false && submittedRevision === editRevision.current) {
					setDirty(false);
					setConflict(false);
					setAppliedInitial(initialSignature);
				}
			}}
		>
			<div className="grid gap-4 md:grid-cols-2">
				<div className="space-y-1.5">
					<Label htmlFor="rule-card-key">Card key</Label>
					<Input
						aria-describedby="rule-card-key-hint"
						disabled={cardKeyLocked}
						id="rule-card-key"
						onChange={(event) => set("cardKey", event.target.value)}
						pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
						required
						value={values.cardKey}
					/>
					<p className="text-xs text-ink-subtle" id="rule-card-key-hint">
						Lowercase letters, numbers, and hyphens.
					</p>
				</div>
				<div className="space-y-1.5">
					<Label htmlFor="rule-card-title">Title</Label>
					<Input
						id="rule-card-title"
						onChange={(event) => set("title", event.target.value)}
						required
						value={values.title}
					/>
				</div>
			</div>

			<fieldset className="space-y-4 rounded-lg border border-hairline bg-surface-2 p-4">
				<legend className="px-1 text-sm font-medium text-foreground">
					Matching
				</legend>
				<div className="space-y-1.5">
					<Label htmlFor="rule-card-phrases">Phrases (one per line)</Label>
					<Textarea
						aria-describedby="rule-card-phrases-hint"
						id="rule-card-phrases"
						onChange={(event) => set("phrases", event.target.value)}
						value={values.phrases}
					/>
					<p className="text-xs text-ink-subtle" id="rule-card-phrases-hint">
						One phrase per line. Commas also separate entries.
					</p>
				</div>
				<div className="grid gap-4 md:grid-cols-2">
					<div className="space-y-1.5">
						<Label htmlFor="rule-card-keywords-all">
							Required keywords (all)
						</Label>
						<Input
							id="rule-card-keywords-all"
							onChange={(event) => set("keywordsAll", event.target.value)}
							value={values.keywordsAll}
						/>
					</div>
					<div className="space-y-1.5">
						<Label htmlFor="rule-card-keywords-none">Excluded keywords</Label>
						<Input
							id="rule-card-keywords-none"
							onChange={(event) => set("keywordsNone", event.target.value)}
							value={values.keywordsNone}
						/>
					</div>
				</div>
			</fieldset>

			<fieldset className="space-y-4 rounded-lg border border-hairline bg-surface-2 p-4">
				<legend className="px-1 text-sm font-medium text-foreground">
					Action
				</legend>
				<div className="space-y-1.5">
					<Label htmlFor="rule-card-action">Action type</Label>
					<Select
						onValueChange={(value) =>
							set("actionType", value === "escalate" ? "escalate" : "answer")
						}
						value={values.actionType}
					>
						<SelectTrigger
							aria-label="Action type"
							className="w-full sm:w-56"
							id="rule-card-action"
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="answer">Answer</SelectItem>
							<SelectItem value="escalate">Escalate</SelectItem>
						</SelectContent>
					</Select>
				</div>
				{values.actionType === "answer" ? (
					<div className="space-y-1.5">
						<Label htmlFor="rule-card-answer">Answer</Label>
						<Textarea
							id="rule-card-answer"
							onChange={(event) => set("answer", event.target.value)}
							required
							value={values.answer}
						/>
					</div>
				) : (
					<div className="grid gap-4 md:grid-cols-2">
						<div className="space-y-1.5">
							<Label htmlFor="rule-card-reason">Reason</Label>
							<Input
								id="rule-card-reason"
								onChange={(event) => set("reason", event.target.value)}
								value={values.reason}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="rule-card-escalate-department">Department</Label>
							<Input
								id="rule-card-escalate-department"
								onChange={(event) =>
									set("escalateDepartment", event.target.value)
								}
								value={values.escalateDepartment}
							/>
						</div>
					</div>
				)}
			</fieldset>

			<div className="grid gap-4 md:grid-cols-3">
				<div className="space-y-1.5">
					<Label htmlFor="rule-card-priority">Priority</Label>
					<Input
						className="tabular-nums"
						id="rule-card-priority"
						inputMode="numeric"
						onChange={(event) => set("priority", event.target.value)}
						type="number"
						value={values.priority}
					/>
				</div>
				<div className="space-y-1.5">
					<Label htmlFor="rule-card-department">Department scope</Label>
					<Input
						id="rule-card-department"
						onChange={(event) => set("department", event.target.value)}
						value={values.department}
					/>
				</div>
				<div className="space-y-1.5">
					<Label htmlFor="rule-card-source">Source</Label>
					<Input
						id="rule-card-source"
						onChange={(event) => set("source", event.target.value)}
						value={values.source}
					/>
				</div>
			</div>

			<div className="space-y-1.5">
				<Label htmlFor="rule-card-source-url">Source URL</Label>
				<Input
					id="rule-card-source-url"
					onChange={(event) => set("sourceUrl", event.target.value)}
					value={values.sourceUrl}
				/>
			</div>

			{conflict ? (
				<p
					className="rounded-lg border border-destructive/25 bg-destructive/10 p-3 text-sm text-destructive"
					role="alert"
				>
					A newer version arrived. Review your edits before saving.
				</p>
			) : null}
			<div className="flex flex-wrap gap-2">
				<Button disabled={saving} type="submit">
					{saving ? "Saving…" : submitLabel}
				</Button>
				{onCancel ? (
					<Button
						className="active:bg-surface-3"
						onClick={onCancel}
						type="button"
						variant="outline"
					>
						Cancel
					</Button>
				) : null}
			</div>
		</form>
	);
};
