import { zodResolver } from "@hookform/resolvers/zod";
import { api } from "@workspace/backend/api";
import type { Doc, Id } from "@workspace/backend/types";
import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import {
	Button,
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
	Input,
} from "@workspace/ui";
import { useAction, useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { useAtomValue, useSetAtom } from "jotai";
import { useState } from "react";
import { useForm } from "react-hook-form";
import z from "zod";
import { WidgetHeader } from "@/features/widget/components/widget-header";
import {
	challengeTokenAtom,
	contactSessionIdAtomFamily,
	errorMessageAtom,
	organizationIdAtom,
	screenAtom,
	vapiSecretsAtom,
} from "../../atoms/widget-atoms";

const formSchema = z.object({
	name: z.string().min(1, "Name is required"),
	email: z.email("Invalid email address"),
});

export default function WidgetAuthScreen() {
	const setScreen = useSetAtom(screenAtom);
	const setErrorMessage = useSetAtom(errorMessageAtom);
	const setVapiSecrets = useSetAtom(vapiSecretsAtom);
	const organizationId = useAtomValue(organizationIdAtom);
	const challengeToken = useAtomValue(challengeTokenAtom);
	const setChallengeToken = useSetAtom(challengeTokenAtom);
	const setContactSessionId = useSetAtom(
		contactSessionIdAtomFamily(organizationId || ""),
	);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const form = useForm<z.infer<typeof formSchema>>({
		resolver: zodResolver(formSchema),
		defaultValues: {
			name: "",
			email: "",
		},
	});

	const createContactSession = useMutation(api.public.contactSessions.create);
	const issueChallenge = useMutation(api.public.challenges.issue);
	const getVapiSecrets = useAction(api.public.secrets.getVapiSecrets);

	const onSubmit = async (values: z.infer<typeof formSchema>) => {
		setSubmitError(null);
		if (!organizationId) {
			setSubmitError("Organization ID is missing. Please try again later.");
			return;
		}

		const metadata: Doc<"contactSessions">["metadata"] =
			typeof window !== "undefined"
				? {
						userAgent: navigator.userAgent,
						language: navigator.language,
						screenResolution: `${screen.width}×${screen.height}`,
						viewportSize: `${window.innerWidth}×${window.innerHeight}`,
						timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
						timezoneOffset: new Date().getTimezoneOffset(),
						cookieEnabled: navigator.cookieEnabled,
					}
				: {};

		try {
			const openSession = (token: string) =>
				createContactSession({
					...values,
					organizationId,
					challengeToken: token,
					metadata,
				});

			let contactSessionId: Id<"contactSessions">;
			if (challengeToken) {
				setChallengeToken(null);
				try {
					contactSessionId = await openSession(challengeToken);
				} catch (error) {
					if (!(error instanceof ConvexError)) throw error;
					const issued = await issueChallenge({ organizationId });
					contactSessionId = await openSession(issued.token);
				}
			} else {
				const issued = await issueChallenge({ organizationId });
				contactSessionId = await openSession(issued.token);
			}

			setContactSessionId(contactSessionId);

			void getVapiSecrets({ contactSessionId })
				.then((secrets) => {
					setVapiSecrets(secrets);
				})
				.catch(() => {
					setVapiSecrets(null);
				});

			setScreen("selection");
		} catch (error) {
			const message =
				error instanceof ConvexError
					? (error.data as { message?: string } | undefined)?.message ||
						"Unable to start your session. Please try again."
					: "Unable to start your session. Please try again.";
			setSubmitError(message);
			setErrorMessage(message);
		}
	};

	return (
		<div className="flex h-full flex-col bg-surface-1">
			<WidgetHeader
				title="Welcome to Askly"
				subtitle="Please enter your details to continue"
			/>
			<div className="flex-1 overflow-y-auto p-6">
				<Form {...form}>
					<form
						className="flex flex-col gap-y-5 animate-in fade-in slide-in-from-bottom-4 duration-700"
						onSubmit={form.handleSubmit(onSubmit)}
					>
						{submitError && (
							<p
								role="alert"
								aria-live="polite"
								className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive"
							>
								{submitError}
							</p>
						)}
						<FormField
							control={form.control}
							name="name"
							render={({ field }) => (
								<FormItem className="space-y-1.5">
									<FormLabel className="ml-1 text-xs font-medium text-ink-subtle">
										Name
									</FormLabel>
									<FormControl>
										<Input
											className="h-11 rounded-2xl border-hairline bg-surface-2 px-4 text-sm transition-[border-color,background-color,box-shadow] duration-150 focus:border-hairline-strong focus:bg-surface-1 focus:ring-2 focus:ring-ring/30"
											placeholder="John Doe"
											{...field}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="email"
							render={({ field }) => (
								<FormItem className="space-y-1.5">
									<FormLabel className="ml-1 text-xs font-medium text-ink-subtle">
										Email
									</FormLabel>
									<FormControl>
										<Input
											className="h-11 rounded-2xl border-hairline bg-surface-2 px-4 text-sm transition-[border-color,background-color,box-shadow] duration-150 focus:border-hairline-strong focus:bg-surface-1 focus:ring-2 focus:ring-ring/30"
											placeholder="john@example.com"
											{...field}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<p className="text-xs leading-relaxed text-ink-subtle">
							By continuing, you agree that we store your name, email and basic
							browser details to answer your questions. See our{" "}
							<a
								className="text-link-accent underline underline-offset-2"
								href={`${PUBLIC_APP_ORIGIN}/privacy`}
								rel="noreferrer"
								target="_blank"
							>
								privacy notice
							</a>{" "}
							and{" "}
							<a
								className="text-link-accent underline underline-offset-2"
								href={`${PUBLIC_APP_ORIGIN}/terms`}
								rel="noreferrer"
								target="_blank"
							>
								terms
							</a>
							. You can export or delete your data from the chat menu.
						</p>

						<Button
							type="submit"
							size="lg"
							disabled={form.formState.isSubmitting}
							className="mt-4 h-11 w-full rounded-2xl bg-primary text-sm font-medium text-primary-foreground shadow-sm transition-[background-color,box-shadow,transform] duration-150 hover:bg-primary-hover active:scale-[0.98]"
						>
							{form.formState.isSubmitting ? "Connecting..." : "Continue"}
						</Button>
					</form>
				</Form>
			</div>
		</div>
	);
}
