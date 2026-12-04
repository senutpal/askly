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
			className="space-y-4"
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
						id="rule-card-key"
						value={values.cardKey}
						disabled={cardKeyLocked}
						required
						pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
						onChange={(event) => set("cardKey", event.target.value)}
					/>
				</div>
				<div className="space-y-1.5">
					<Label htmlFor="rule-card-title">Title</Label>
					<Input
						id="rule-card-title"
						value={values.title}
						required
						onChange={(event) => set("title", event.target.value)}
					/>
				</div>
			</div>

			<fieldset className="space-y-3 rounded-lg border p-4">
				<legend className="px-1 text-sm font-medium">Matching</legend>
				<div className="space-y-1.5">
					<Label htmlFor="rule-card-phrases">Phrases (one per line)</Label>
					<Textarea
						id="rule-card-phrases"
						value={values.phrases}
						onChange={(event) => set("phrases", event.target.value)}
					/>
				</div>
				<div className="grid gap-4 md:grid-cols-2">
					<div className="space-y-1.5">
						<Label htmlFor="rule-card-keywords-all">
							Required keywords (all)
						</Label>
						<Input
							id="rule-card-keywords-all"
							value={values.keywordsAll}
							onChange={(event) => set("keywordsAll", event.target.value)}
						/>
					</div>
					<div className="space-y-1.5">
						<Label htmlFor="rule-card-keywords-none">Excluded keywords</Label>
						<Input
							id="rule-card-keywords-none"
							value={values.keywordsNone}
							onChange={(event) => set("keywordsNone", event.target.value)}
						/>
					</div>
				</div>
			</fieldset>

			<fieldset className="space-y-3 rounded-lg border p-4">
				<legend className="px-1 text-sm font-medium">Action</legend>
				<div className="space-y-1.5">
					<Label htmlFor="rule-card-action">Action type</Label>
					<Select
						value={values.actionType}
						onValueChange={(value) =>
							set("actionType", value === "escalate" ? "escalate" : "answer")
						}
					>
						<SelectTrigger id="rule-card-action" aria-label="Action type">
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
							value={values.answer}
							required
							onChange={(event) => set("answer", event.target.value)}
						/>
					</div>
				) : (
					<div className="grid gap-4 md:grid-cols-2">
						<div className="space-y-1.5">
							<Label htmlFor="rule-card-reason">Reason</Label>
							<Input
								id="rule-card-reason"
								value={values.reason}
								onChange={(event) => set("reason", event.target.value)}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="rule-card-escalate-department">Department</Label>
							<Input
								id="rule-card-escalate-department"
								value={values.escalateDepartment}
								onChange={(event) =>
									set("escalateDepartment", event.target.value)
								}
							/>
						</div>
					</div>
				)}
			</fieldset>

			<div className="grid gap-4 md:grid-cols-3">
				<div className="space-y-1.5">
					<Label htmlFor="rule-card-priority">Priority</Label>
					<Input
						id="rule-card-priority"
						type="number"
						value={values.priority}
						onChange={(event) => set("priority", event.target.value)}
					/>
				</div>
				<div className="space-y-1.5">
					<Label htmlFor="rule-card-department">Department scope</Label>
					<Input
						id="rule-card-department"
						value={values.department}
						onChange={(event) => set("department", event.target.value)}
					/>
				</div>
				<div className="space-y-1.5">
					<Label htmlFor="rule-card-source">Source</Label>
					<Input
						id="rule-card-source"
						value={values.source}
						onChange={(event) => set("source", event.target.value)}
					/>
				</div>
			</div>

			<div className="space-y-1.5">
				<Label htmlFor="rule-card-source-url">Source URL</Label>
				<Input
					id="rule-card-source-url"
					value={values.sourceUrl}
					onChange={(event) => set("sourceUrl", event.target.value)}
				/>
			</div>

			{conflict ? (
				<p className="text-sm text-destructive" role="alert">
					A newer version arrived. Review your edits before saving.
				</p>
			) : null}
			<div className="flex gap-2">
				<Button type="submit" disabled={saving}>
					{saving ? "Saving…" : submitLabel}
				</Button>
				{onCancel ? (
					<Button type="button" variant="outline" onClick={onCancel}>
						Cancel
					</Button>
				) : null}
			</div>
		</form>
	);
};
