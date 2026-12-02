"use client";

import { api } from "@workspace/backend/api";
import {
	Button,
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
	Input,
	Label,
	Skeleton,
	Switch,
} from "@workspace/ui";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";

import { getErrorMessage } from "../lib/convex-error";

export const AiGroundingCard = () => {
	const settings = useQuery(api.private.aiGrounding.get);
	const save = useMutation(api.private.aiGrounding.save);
	const [strictGrounded, setStrictGrounded] = useState<boolean | null>(null);
	const [threshold, setThreshold] = useState<string | null>(null);
	const [isSaving, setIsSaving] = useState(false);

	if (settings === undefined) {
		return <Skeleton className="h-72 w-full rounded-3xl" />;
	}

	const isStrict = strictGrounded ?? settings.strictGrounded;
	const thresholdValue =
		threshold ?? String(settings.retrievalThreshold ?? 0.5);

	const onSave = async () => {
		const parsedThreshold = Number.parseFloat(thresholdValue);
		setIsSaving(true);

		try {
			await save({
				strictGrounded: isStrict,
				retrievalThreshold: Number.isFinite(parsedThreshold)
					? parsedThreshold
					: 0.5,
			});
			setStrictGrounded(null);
			setThreshold(null);
			toast.success("Grounding settings saved");
		} catch (error) {
			toast.error(getErrorMessage(error, "Could not save grounding settings."));
		} finally {
			setIsSaving(false);
		}
	};

	return (
		<Card className="border-border/60">
			<CardHeader>
				<CardTitle>Strict grounded mode</CardTitle>
				<CardDescription>
					Only answer from documents that clear the retrieval threshold.
					Otherwise reply exactly “not in official docs” and escalate the
					conversation to a human.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-6">
				<div className="flex items-center justify-between gap-4">
					<div className="space-y-1">
						<Label htmlFor="strict-grounded">Require grounded answers</Label>
						<p className="text-muted-foreground text-xs">
							Off keeps the current answer style.
						</p>
					</div>
					<Switch
						checked={isStrict}
						disabled={isSaving}
						id="strict-grounded"
						onCheckedChange={setStrictGrounded}
					/>
				</div>

				<div className="space-y-2">
					<Label htmlFor="retrieval-threshold">Retrieval threshold</Label>
					<Input
						className="h-11 rounded-xl bg-muted/40"
						disabled={isSaving || !isStrict}
						id="retrieval-threshold"
						max="1"
						min="0"
						onChange={(event) => setThreshold(event.target.value)}
						step="0.05"
						type="number"
						value={thresholdValue}
					/>
					<p className="text-muted-foreground text-xs">
						Between 0 and 1. Higher values require closer matches before the
						agent answers.
					</p>
				</div>

				<div className="flex justify-end">
					<Button
						className="rounded-xl"
						disabled={isSaving}
						onClick={() => void onSave()}
						type="button"
					>
						{isSaving ? "Saving..." : "Save grounding"}
					</Button>
				</div>
			</CardContent>
		</Card>
	);
};
