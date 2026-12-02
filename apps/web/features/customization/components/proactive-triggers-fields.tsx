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
		<div className="rounded-3xl border border-white/10 bg-white/5 p-1 backdrop-blur-xl dark:bg-black/20">
			<div className="rounded-[1.4rem] bg-background/50 p-6">
				<div className="mb-6 flex items-center gap-3">
					<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
						<Zap className="h-5 w-5" />
					</div>
					<div>
						<h3 className="font-semibold text-lg">Proactive Triggers</h3>
						<p className="text-sm text-muted-foreground">
							Page, dwell, and intent rules with limits
						</p>
					</div>
				</div>

				<div className="space-y-6">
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
						className="rounded-xl"
					>
						<Plus className="h-4 w-4" /> Add trigger
					</Button>
				</div>
			</div>
		</div>
	);
};
