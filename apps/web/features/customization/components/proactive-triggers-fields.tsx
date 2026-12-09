"use client";

import { Button } from "@workspace/ui";
import { Plus, Zap } from "lucide-react";
import { type UseFormReturn, useFieldArray } from "react-hook-form";
import type { FormSchema } from "../schema";
import { emptyProactiveTrigger } from "./build-proactive-triggers-payload";
import { ProactiveTriggerRow } from "./proactive-trigger-row";

interface ProactiveTriggersFieldsProps {
	form: UseFormReturn<FormSchema>;
}

export const ProactiveTriggersFields = ({
	form,
}: ProactiveTriggersFieldsProps) => {
	const disabled = form.formState.isSubmitting;
	const { fields, append, remove } = useFieldArray({
		control: form.control,
		name: "proactiveTriggers",
	});

	return (
		<section className="rounded-lg border border-hairline bg-surface-1">
			<div className="flex items-start gap-3 border-b border-hairline px-5 py-4">
				<div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-hairline bg-surface-2 text-ink-muted">
					<Zap className="size-4" strokeWidth={1.5} />
				</div>
				<div className="min-w-0">
					<h3 className="text-sm font-medium text-foreground">
						Proactive triggers
					</h3>
					<p className="mt-0.5 text-xs text-ink-subtle">
						Page, dwell, and intent rules with limits
					</p>
				</div>
			</div>

			<div className="space-y-4 p-5">
				{fields.map((field, index) => (
					<ProactiveTriggerRow
						key={field.id}
						form={form}
						index={index}
						type={form.watch(`proactiveTriggers.${index}.type`)}
						disabled={disabled}
						onRemove={() => remove(index)}
					/>
				))}

				<Button
					type="button"
					variant="outline"
					disabled={disabled}
					onClick={() => append(emptyProactiveTrigger())}
					className="w-full border-dashed"
				>
					<Plus className="size-4" /> Add trigger
				</Button>
			</div>
		</section>
	);
};
