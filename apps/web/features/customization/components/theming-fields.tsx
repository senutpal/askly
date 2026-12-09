"use client";

import {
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
	Switch,
} from "@workspace/ui";
import { Palette } from "lucide-react";
import type { UseFormReturn } from "react-hook-form";
import type { FormSchema } from "../schema";

interface ThemingFieldsProps {
	form: UseFormReturn<FormSchema>;
}

const COLOR_FIELDS = [
	{ name: "colors.primary", label: "Primary", placeholder: "#5e6ad2" },
	{ name: "colors.background", label: "Background", placeholder: "#ffffff" },
	{ name: "colors.text", label: "Text", placeholder: "#0f1014" },
	{ name: "colors.surface", label: "Surface", placeholder: "#f3f4f7" },
] as const;

export const ThemingFields = ({ form }: ThemingFieldsProps) => {
	const disabled = form.formState.isSubmitting;

	return (
		<section className="rounded-lg border border-hairline bg-surface-1">
			<div className="flex items-start gap-3 border-b border-hairline px-5 py-4">
				<div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-hairline bg-surface-2 text-ink-muted">
					<Palette className="size-4" strokeWidth={1.5} />
				</div>
				<div className="min-w-0">
					<h3 className="text-sm font-medium text-foreground">Theming</h3>
					<p className="mt-0.5 text-xs text-ink-subtle">
						Colors, logo, font, position, and branding
					</p>
				</div>
			</div>
			<div className="p-5">
				<div className="space-y-6">
					<div className="grid gap-4 sm:grid-cols-2">
						{COLOR_FIELDS.map(({ name, label, placeholder }) => (
							<FormField
								key={name}
								control={form.control}
								name={`theming.${name}`}
								render={({ field }) => (
									<FormItem>
										<FormLabel>{label}</FormLabel>
										<div className="flex items-center gap-2">
											<span
												aria-hidden="true"
												className="size-9 shrink-0 rounded-md border border-hairline"
												style={{
													backgroundColor: field.value || placeholder,
												}}
											/>
											<FormControl className="min-w-0 flex-1">
												<Input
													{...field}
													value={field.value ?? ""}
													placeholder={placeholder}
													disabled={disabled}
													className="font-mono text-xs"
												/>
											</FormControl>
										</div>
										<FormMessage />
									</FormItem>
								)}
							/>
						))}
					</div>

					<FormField
						control={form.control}
						name="theming.logo"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Logo URL</FormLabel>
								<FormControl>
									<Input
										{...field}
										value={field.value ?? ""}
										placeholder="https://example.com/logo.png"
										disabled={disabled}
									/>
								</FormControl>
								<FormDescription>
									Shown in the widget header. Leave empty to use the default.
								</FormDescription>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="theming.font"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Font</FormLabel>
								<FormControl>
									<Input
										{...field}
										value={field.value ?? ""}
										placeholder="Inter, sans-serif"
										disabled={disabled}
									/>
								</FormControl>
								<FormDescription>CSS font-family value.</FormDescription>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="theming.position"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Position</FormLabel>
								<Select
									disabled={disabled}
									onValueChange={field.onChange}
									value={field.value}
								>
									<FormControl>
										<SelectTrigger className="w-full">
											<SelectValue placeholder="Select position" />
										</SelectTrigger>
									</FormControl>
									<SelectContent>
										<SelectItem value="bottom-right">Bottom right</SelectItem>
										<SelectItem value="bottom-left">Bottom left</SelectItem>
									</SelectContent>
								</Select>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="theming.branding.name"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Brand name</FormLabel>
								<FormControl>
									<Input
										{...field}
										value={field.value ?? ""}
										placeholder="Askly"
										disabled={disabled}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="theming.branding.url"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Brand URL</FormLabel>
								<FormControl>
									<Input
										{...field}
										value={field.value ?? ""}
										placeholder="https://example.com"
										disabled={disabled}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="theming.branding.showPoweredBy"
						render={({ field }) => (
							<FormItem className="flex items-center justify-between gap-4 rounded-md border border-hairline bg-surface-2 px-4 py-3">
								<div className="space-y-0.5">
									<FormLabel>Show powered-by branding</FormLabel>
									<FormDescription>
										Display a &quot;Powered by&quot; line in the widget.
									</FormDescription>
								</div>
								<FormControl>
									<Switch
										checked={field.value}
										onCheckedChange={field.onChange}
										disabled={disabled}
									/>
								</FormControl>
							</FormItem>
						)}
					/>
				</div>
			</div>
		</section>
	);
};
