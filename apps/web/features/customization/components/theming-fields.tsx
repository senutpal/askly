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
	{ name: "colors.primary", label: "Primary", placeholder: "#3b82f6" },
	{ name: "colors.background", label: "Background", placeholder: "#ffffff" },
	{ name: "colors.text", label: "Text", placeholder: "#111827" },
	{ name: "colors.surface", label: "Surface", placeholder: "#f3f4f6" },
] as const;

export const ThemingFields = ({ form }: ThemingFieldsProps) => {
	const disabled = form.formState.isSubmitting;

	return (
		<div className="rounded-3xl border border-white/10 bg-white/5 p-1 backdrop-blur-xl dark:bg-black/20">
			<div className="rounded-[1.4rem] bg-background/50 p-6">
				<div className="mb-6 flex items-center gap-3">
					<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
						<Palette className="h-5 w-5" />
					</div>
					<div>
						<h3 className="font-semibold text-lg">Theming</h3>
						<p className="text-sm text-muted-foreground">
							Colors, logo, font, position, and branding
						</p>
					</div>
				</div>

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
										<FormControl>
											<Input
												{...field}
												value={field.value ?? ""}
												placeholder={placeholder}
												disabled={disabled}
												className="rounded-xl border-border/50 bg-background/50 focus:ring-primary/20"
											/>
										</FormControl>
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
										className="rounded-xl border-border/50 bg-background/50 focus:ring-primary/20"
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
										className="rounded-xl border-border/50 bg-background/50 focus:ring-primary/20"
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
										<SelectTrigger className="rounded-xl border-border/50 bg-background/50">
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
										className="rounded-xl border-border/50 bg-background/50 focus:ring-primary/20"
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
										className="rounded-xl border-border/50 bg-background/50 focus:ring-primary/20"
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
							<FormItem className="flex items-center justify-between rounded-xl border border-border/50 bg-background/50 px-4 py-3">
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
		</div>
	);
};
