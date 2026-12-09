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
import { type LucideIcon, MessageSquare, Sparkles, Wand2 } from "lucide-react";
import type { ReactNode } from "react";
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

const SettingsSection = ({
	icon: Icon,
	title,
	description,
	children,
}: {
	icon: LucideIcon;
	title: string;
	description: string;
	children: ReactNode;
}) => (
	<section className="rounded-lg border border-hairline bg-surface-1">
		<div className="flex items-start gap-3 border-b border-hairline px-5 py-4">
			<div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-hairline bg-surface-2 text-ink-muted">
				<Icon className="size-4" strokeWidth={1.5} />
			</div>
			<div className="min-w-0">
				<h3 className="text-sm font-medium text-foreground">{title}</h3>
				<p className="mt-0.5 text-xs text-ink-subtle">{description}</p>
			</div>
		</div>
		<div className="p-5">{children}</div>
	</section>
);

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
		<div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
			<div className="min-w-0">
				<Form {...form}>
					<form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)}>
						<SettingsSection
							icon={MessageSquare}
							title="Chat configuration"
							description="Customize the welcome experience"
						>
							<FormField
								control={form.control}
								name="greetMessage"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Greeting message</FormLabel>
										<FormControl>
											<Textarea
												{...field}
												placeholder="Welcome message..."
												rows={3}
												className="resize-none"
											/>
										</FormControl>
										<FormDescription>
											The first message users see when opening the chat.
										</FormDescription>
										<FormMessage />
									</FormItem>
								)}
							/>
						</SettingsSection>

						<SettingsSection
							icon={Sparkles}
							title="Quick suggestions"
							description="Help users get started faster"
						>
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
														/>
													</FormControl>
													<FormMessage />
												</FormItem>
											)}
										/>
									),
								)}
							</div>
						</SettingsSection>

						{hasVapiPlugin && (
							<SettingsSection
								icon={Wand2}
								title="Voice settings"
								description="Powered by Vapi"
							>
								<div className="space-y-4">
									<VapiFormField form={form} />
								</div>
							</SettingsSection>
						)}

						{isAdmin && <ThemingFields form={form} />}

						{isAdmin && <ProactiveTriggersFields form={form} />}

						<div className="flex justify-end">
							<Button
								disabled={form.formState.isSubmitting}
								type="submit"
								size="lg"
								className="w-full sm:w-auto"
							>
								{form.formState.isSubmitting ? "Saving..." : "Save changes"}
							</Button>
						</div>
					</form>
				</Form>
			</div>

			<div className="hidden lg:block">
				<div className="sticky top-6">
					<WidgetPreview data={watchedValues} />
				</div>
			</div>
		</div>
	);
};
