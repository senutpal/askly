"use client";

import { Button, Card, CardContent, Label, Textarea } from "@workspace/ui";
import type { FaqDraft, FaqField } from "./faq-draft";

type FaqCardProps = {
	faq: FaqDraft;
	onChange: (id: string, field: FaqField, value: string) => void;
	onRemove: (id: string) => void;
};

export const FaqCard = ({ faq, onChange, onRemove }: FaqCardProps) => (
	<Card>
		<CardContent className="space-y-3 pt-6">
			<div className="space-y-1">
				<Label htmlFor={`q-${faq.id}`}>Question</Label>
				<Textarea
					id={`q-${faq.id}`}
					value={faq.question}
					onChange={(e) => onChange(faq.id, "question", e.target.value)}
				/>
			</div>
			<div className="space-y-1">
				<Label htmlFor={`a-${faq.id}`}>Answer</Label>
				<Textarea
					id={`a-${faq.id}`}
					value={faq.answer}
					onChange={(e) => onChange(faq.id, "answer", e.target.value)}
				/>
			</div>
			<Button variant="destructive" size="sm" onClick={() => onRemove(faq.id)}>
				Remove
			</Button>
		</CardContent>
	</Card>
);
