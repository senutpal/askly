"use client";

import { Button, Card, CardContent, Label, Textarea } from "@workspace/ui";
import type { FaqDraft, FaqField } from "./faq-draft";

type FaqCardProps = {
	faq: FaqDraft;
	onChange: (id: string, field: FaqField, value: string) => void;
	onRemove: (id: string) => void;
};

export const FaqCard = ({ faq, onChange, onRemove }: FaqCardProps) => (
	<Card className="border-hairline bg-surface-1 shadow-none">
		<CardContent className="space-y-4 pt-6">
			<div className="space-y-1.5">
				<Label htmlFor={`q-${faq.id}`}>Question</Label>
				<Textarea
					className="min-h-20 resize-y"
					id={`q-${faq.id}`}
					onChange={(event) => onChange(faq.id, "question", event.target.value)}
					value={faq.question}
				/>
			</div>
			<div className="space-y-1.5">
				<Label htmlFor={`a-${faq.id}`}>Answer</Label>
				<Textarea
					className="min-h-24 resize-y"
					id={`a-${faq.id}`}
					onChange={(event) => onChange(faq.id, "answer", event.target.value)}
					value={faq.answer}
				/>
			</div>
			<Button
				aria-label="Remove this FAQ"
				className="self-start"
				onClick={() => onRemove(faq.id)}
				size="sm"
				variant="destructive"
			>
				Remove
			</Button>
		</CardContent>
	</Card>
);
