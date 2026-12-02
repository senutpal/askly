"use client";

import {
	PROACTIVE_ACTIONS,
	PROACTIVE_TRIGGER_TYPES,
} from "@workspace/shared/proactive";
import {
	Button,
	FormControl,
	FormDescription,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
	Input,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
	Textarea,
} from "@workspace/ui";
import type { UseFormReturn } from "react-hook-form";
import type { FormSchema } from "../schema";

interface ProactiveTriggerRowProps {
	form: UseFormReturn<FormSchema>;
	index: number;
	type: string;
	disabled: boolean;
	onRemove: () => void;
}

const LABELS = {
	page: "Page URL match",
	dwell: "Dwell time",
	intent: "Intent keywords",
} as const;

const NumberFieldNames = ["afterMs", "maxPerSession", "cooldownMs"] as const;
type NumberFieldName = (typeof NumberFieldNames)[number];

const NumberInput = ({
	name,
	form,
	label,
	min,
	disabled,
}: {
	name: `proactiveTriggers.${number}.${NumberFieldName}`;
	form: UseFormReturn<FormSchema>;
	label: string;
	min: number;
	disabled: boolean;
}) => (
	<FormField
		control={form.control}
		name={name}
		render={({ field: f }) => (
			<FormItem>
				<FormLabel>{label}</FormLabel>
				<FormControl>
					<Input
						{...f}
						type="number"
						min={min}
						value={f.value}
						onChange={(e) => f.onChange(e.target.valueAsNumber)}
						disabled={disabled}
						className="rounded-xl border-border/50 bg-background/50"
					/>
				</FormControl>
				<FormMessage />
			</FormItem>
		)}
	/>
);

export const ProactiveTriggerRow = ({
	form,
	index,
	type,
	disabled,
	onRemove,
}: ProactiveTriggerRowProps) => (
	<div className="space-y-4 rounded-2xl border border-border/50 p-4">
		<div className="flex items-center justify-between">
			<span className="text-sm font-semibold">Rule {index + 1}</span>
			<Button
				type="button"
				variant="ghost"
				size="sm"
				disabled={disabled}
				onClick={onRemove}
			>
				Remove
			</Button>
		</div>

		<div className="grid gap-4 sm:grid-cols-2">
			<FormField
				control={form.control}
				name={`proactiveTriggers.${index}.type`}
				render={({ field: f }) => (
					<FormItem>
						<FormLabel>Trigger type</FormLabel>
						<Select
							disabled={disabled}
							onValueChange={f.onChange}
							value={f.value}
						>
							<FormControl>
								<SelectTrigger className="rounded-xl border-border/50 bg-background/50">
									<SelectValue />
								</SelectTrigger>
							</FormControl>
							<SelectContent>
								{PROACTIVE_TRIGGER_TYPES.map((t) => (
									<SelectItem key={t} value={t}>
										{LABELS[t]}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<FormMessage />
					</FormItem>
				)}
			/>

			<FormField
				control={form.control}
				name={`proactiveTriggers.${index}.action`}
				render={({ field: f }) => (
					<FormItem>
						<FormLabel>Action</FormLabel>
						<Select
							disabled={disabled}
							onValueChange={f.onChange}
							value={f.value}
						>
							<FormControl>
								<SelectTrigger className="rounded-xl border-border/50 bg-background/50">
									<SelectValue />
								</SelectTrigger>
							</FormControl>
							<SelectContent>
								{PROACTIVE_ACTIONS.map((a) => (
									<SelectItem key={a} value={a}>
										{a === "open-chat" ? "Open chat" : "Show prompt"}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<FormMessage />
					</FormItem>
				)}
			/>
		</div>

		{type === "page" && (
			<FormField
				control={form.control}
				name={`proactiveTriggers.${index}.matchUrl`}
				render={({ field: f }) => (
					<FormItem>
						<FormLabel>Page URL match</FormLabel>
						<FormControl>
							<Input
								{...f}
								placeholder="/pricing or https://example.com/*"
								disabled={disabled}
								className="rounded-xl border-border/50 bg-background/50"
							/>
						</FormControl>
						<FormDescription>
							Substring or * wildcard match against the page URL.
						</FormDescription>
						<FormMessage />
					</FormItem>
				)}
			/>
		)}

		{type === "dwell" && (
			<div className="space-y-1">
				<NumberInput
					name={`proactiveTriggers.${index}.afterMs`}
					form={form}
					label="Dwell time (ms)"
					min={0}
					disabled={disabled}
				/>
				<FormDescription>
					Fire after the visitor stays this long on the page.
				</FormDescription>
			</div>
		)}

		{type === "intent" && (
			<FormField
				control={form.control}
				name={`proactiveTriggers.${index}.keywords`}
				render={({ field: f }) => (
					<FormItem>
						<FormLabel>Intent keywords</FormLabel>
						<FormControl>
							<Input
								{...f}
								placeholder="pricing, refund, cancel"
								disabled={disabled}
								className="rounded-xl border-border/50 bg-background/50"
							/>
						</FormControl>
						<FormDescription>
							Comma-separated keywords matched against page URL and title.
						</FormDescription>
						<FormMessage />
					</FormItem>
				)}
			/>
		)}

		<FormField
			control={form.control}
			name={`proactiveTriggers.${index}.message`}
			render={({ field: f }) => (
				<FormItem>
					<FormLabel>Proactive message</FormLabel>
					<FormControl>
						<Textarea
							{...f}
							placeholder="Need help with anything?"
							rows={2}
							disabled={disabled}
							className="rounded-xl border-border/50 bg-background/50"
						/>
					</FormControl>
					<FormMessage />
				</FormItem>
			)}
		/>

		<div className="grid gap-4 sm:grid-cols-2">
			<NumberInput
				name={`proactiveTriggers.${index}.maxPerSession`}
				form={form}
				label="Max firings per session"
				min={1}
				disabled={disabled}
			/>
			<NumberInput
				name={`proactiveTriggers.${index}.cooldownMs`}
				form={form}
				label="Cooldown (ms)"
				min={0}
				disabled={disabled}
			/>
		</div>
	</div>
);
