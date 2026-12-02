"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { api } from "@workspace/backend/api";
import type { Doc } from "@workspace/backend/types";
import {
	Button,
	Form,
	FormControl,
	FormDescription,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
	Input,
	Textarea,
	useForm,
} from "@workspace/ui";
import { useMutation, useQuery } from "convex/react";
import { MessageSquare, Sparkles, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { VapiFormField } from "@/features/integrations/components/vapi-form-fields";
import { describeError, logger } from "@/lib/logger";
import { type FormSchema, widgetSettingsSchema } from "../schema";
import {
	buildProactiveTriggersPayload,
	toProactiveTriggerForm,
} from "./build-proactive-triggers-payload";
import { buildThemingPayload } from "./build-theming-payload";
import { ProactiveTriggersFields } from "./proactive-triggers-fields";
import { ThemingFields } from "./theming-fields";
import { WidgetPreview } from "./widget-preview";

export type { FormSchema } from "../schema";
export { widgetSettingsSchema } from "../schema";

type widgetSettings = Doc<"widgetSettings">;

interface CustomisationFormProps {
	initialData?: widgetSettings | null;
	hasVapiPlugin: boolean;
}

export const CustomizationForm = ({
	initialData,
	hasVapiPlugin,
}: CustomisationFormProps) => {
	const upsertWidgetSettings = useMutation(api.private.widgetSettings.upsert);
	const myRole = useQuery(api.private.memberships.myRole);
	const isAdmin = myRole?.isAdmin === true;

	const form = useForm<FormSchema>({
		resolver: zodResolver(widgetSettingsSchema),
		defaultValues: {
			greetMessage:
				initialData?.greetMessage || "Hi, How can I help you today ?",
			defaultSuggestions: {
				suggestion1: initialData?.defaultSuggestions?.suggestion1 ?? "",
				suggestion2: initialData?.defaultSuggestions?.suggestion2 ?? "",
				suggestion3: initialData?.defaultSuggestions?.suggestion3 ?? "",
			},
			vapiSettings: {
				assistantId: initialData?.vapiSettings?.assistantId ?? "",
				phoneNumber: initialData?.vapiSettings?.phoneNumber ?? "",
			},
			proactiveTriggers: (initialData?.proactiveTriggers ?? []).map(
				toProactiveTriggerForm,
			),
			theming: {
				colors: {
					primary: initialData?.theming?.colors?.primary ?? "",
					background: initialData?.theming?.colors?.background ?? "",
					text: initialData?.theming?.colors?.text ?? "",
					surface: initialData?.theming?.colors?.surface ?? "",
				},
				logo: initialData?.theming?.logo ?? "",
				font: initialData?.theming?.font ?? "",
				position: initialData?.theming?.position ?? "bottom-right",
				branding: {
					name: initialData?.theming?.branding?.name ?? "",
					url: initialData?.theming?.branding?.url ?? "",
					showPoweredBy: initialData?.theming?.branding?.showPoweredBy ?? true,
				},
			},
		},
	});

	const watchedValues = form.watch();

	const onSubmit = async (values: FormSchema) => {
		try {
			const vapiSettings: widgetSettings["vapiSettings"] = {
				assistantId:
					values.vapiSettings.assistantId === "none"
						? ""
						: values.vapiSettings.assistantId,
				phoneNumber:
					values.vapiSettings.phoneNumber === "none"
						? ""
						: values.vapiSettings.phoneNumber,
			};

			await upsertWidgetSettings({
				greetMessage: values.greetMessage,
				defaultSuggestions: values.defaultSuggestions,
				vapiSettings,
				...(isAdmin
					? {
							theming: buildThemingPayload(values.theming),
							proactiveTriggers: buildProactiveTriggersPayload(
								values.proactiveTriggers,
							),
						}
					: {}),
			});
			toast.success("Widget settings saved");
		} catch (error) {
			logger.error("widget settings save failed", {
				error: describeError(error),
			});
			toast.error("Something went wrong");
		}
	};

	return (
		<div className="grid gap-8 lg:grid-cols-2">
			<div className="space-y-6">
				<Form {...form}>
					<form className="space-y-8" onSubmit={form.handleSubmit(onSubmit)}>
						<div className="rounded-3xl border border-white/10 bg-white/5 p-1 backdrop-blur-xl dark:bg-black/20">
							<div className="rounded-[1.4rem] bg-background/50 p-6">
								<div className="mb-6 flex items-center gap-3">
									<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
										<MessageSquare className="h-5 w-5" />
									</div>
									<div>
										<h3 className="font-semibold text-lg">
											Chat Configuration
										</h3>
										<p className="text-sm text-muted-foreground">
											Customize the welcome experience
										</p>
									</div>
								</div>

								<div className="space-y-6">
									<FormField
										control={form.control}
										name="greetMessage"
										render={({ field }) => (
											<FormItem>
												<FormLabel>Greeting Message</FormLabel>
												<FormControl>
													<Textarea
														{...field}
														placeholder="Welcome message..."
														rows={3}
														className="resize-none rounded-xl border-border/50 bg-background/50 focus:ring-primary/20"
													/>
												</FormControl>
												<FormDescription>
													The first message users see when opening the chat.
												</FormDescription>
												<FormMessage />
											</FormItem>
										)}
									/>
								</div>
							</div>
						</div>

						<div className="rounded-3xl border border-white/10 bg-white/5 p-1 backdrop-blur-xl dark:bg-black/20">
							<div className="rounded-[1.4rem] bg-background/50 p-6">
								<div className="mb-6 flex items-center gap-3">
									<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
										<Sparkles className="h-5 w-5" />
									</div>
									<div>
										<h3 className="font-semibold text-lg">Quick Suggestions</h3>
										<p className="text-sm text-muted-foreground">
											Help users get started faster
										</p>
									</div>
								</div>

								<div className="space-y-4">
									{(["suggestion1", "suggestion2", "suggestion3"] as const).map(
										(suggestionKey, index) => (
											<FormField
												key={suggestionKey}
												control={form.control}
												name={`defaultSuggestions.${suggestionKey}`}
												render={({ field }) => (
													<FormItem>
														<FormLabel>Suggestion {index + 1}</FormLabel>
														<FormControl>
															<Input
																{...field}
																placeholder={`e.g. Question ${index + 1}`}
																className="rounded-xl border-border/50 bg-background/50 focus:ring-primary/20"
															/>
														</FormControl>
														<FormMessage />
													</FormItem>
												)}
											/>
										),
									)}
								</div>
							</div>
						</div>

						{hasVapiPlugin && (
							<div className="rounded-3xl border border-white/10 bg-white/5 p-1 backdrop-blur-xl dark:bg-black/20">
								<div className="rounded-[1.4rem] bg-background/50 p-6">
									<div className="mb-6 flex items-center gap-3">
										<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
											<Wand2 className="h-5 w-5" />
										</div>
										<div>
											<h3 className="font-semibold text-lg">Voice Settings</h3>
											<p className="text-sm text-muted-foreground">
												Powered by Vapi
											</p>
										</div>
									</div>

									<div className="space-y-6">
										<VapiFormField form={form} />
									</div>
								</div>
							</div>
						)}

						{isAdmin && <ThemingFields form={form} />}

						{isAdmin && <ProactiveTriggersFields form={form} />}

						<div className="flex justify-end pt-4">
							<Button
								disabled={form.formState.isSubmitting}
								type="submit"
								size="lg"
								className="w-full rounded-xl text-base sm:w-auto"
							>
								{form.formState.isSubmitting ? "Saving..." : "Save Changes"}
							</Button>
						</div>
					</form>
				</Form>
			</div>

			<div className="relative hidden lg:block">
				<div className="sticky top-15">
					<WidgetPreview data={watchedValues} />
				</div>
			</div>
		</div>
	);
};
