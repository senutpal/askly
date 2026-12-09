"use client";

import { api } from "@workspace/backend/api";
import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	Form,
	FormControl,
	FormField,
	FormItem,
	Input,
	Label,
	Separator,
} from "@workspace/ui";
import { useAction, useMutation } from "convex/react";
import { useQuery } from "convex-helpers/react/cache/hooks";
import { Globe2, Phone, PhoneCall, Workflow } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";
import { describeError, logger } from "@/lib/logger";
import { type Feature, PluginCard } from "../plugins-card";
import { VapiConnectedView } from "../vapi-connected-view";

const vapiFeatures: Feature[] = [
	{
		icon: Globe2,
		label: "Web Voice Calls",
		description: "Voice chat directly in your app",
	},
	{
		icon: Phone,
		label: "Phone Numbers",
		description: "Get dedicated business lines",
	},
	{
		icon: PhoneCall,
		label: "Outbound Calls",
		description: "Automated customer outreach",
	},
	{
		icon: Workflow,
		label: "Workflows",
		description: "Custom conversation flows",
	},
];

const formSchema = z.object({
	publicApiKey: z.string().min(1, { message: "Public API Key is required" }),
	privateApiKey: z.string().min(1, { message: "Private API Key is required" }),
});

const VapiPluginForm = ({
	open,
	setOpen,
}: {
	open: boolean;
	setOpen: (value: boolean) => void;
}) => {
	const upsertSecret = useAction(api.private.secrets.upsert);
	const form = useForm<z.infer<typeof formSchema>>({
		defaultValues: {
			publicApiKey: "",
			privateApiKey: "",
		},
	});

	const onSubmit = async (values: z.infer<typeof formSchema>) => {
		try {
			await upsertSecret({
				service: "vapi",
				value: {
					publicApiKey: values.publicApiKey,
					privateApiKey: values.privateApiKey,
				},
			});
			setOpen(false);
			toast.success("API keys saved");
		} catch (err) {
			logger.error("vapi secret save failed", {
				error: describeError(err),
			});
			toast.error("Something went wrong");
		}
	};
	return (
		<Dialog onOpenChange={setOpen} open={open}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Enable Vapi</DialogTitle>
					<DialogDescription>
						Your API keys are encrypted before storage.
					</DialogDescription>
				</DialogHeader>
				<Form {...form}>
					<form
						className="mt-2 flex flex-col gap-y-5"
						onSubmit={form.handleSubmit(onSubmit)}
					>
						<FormField
							control={form.control}
							name="publicApiKey"
							render={({ field }) => (
								<FormItem>
									<Label>Public API Key</Label>
									<FormControl>
										<Input
											{...field}
											placeholder="Your Public API Key"
											type="password"
											className="h-11 bg-surface-2"
										/>
									</FormControl>
								</FormItem>
							)}
						/>
						<FormField
							control={form.control}
							name="privateApiKey"
							render={({ field }) => (
								<FormItem>
									<Label>Private API Key</Label>
									<FormControl>
										<Input
											{...field}
											placeholder="Your Private API Key"
											type="password"
											className="h-11 bg-surface-2"
										/>
									</FormControl>
								</FormItem>
							)}
						/>
						<DialogFooter>
							<Button
								disabled={form.formState.isSubmitting}
								type="submit"
								className="w-full"
							>
								{form.formState.isSubmitting ? "Connecting..." : "Connect Vapi"}
							</Button>
						</DialogFooter>
					</form>
				</Form>
			</DialogContent>
		</Dialog>
	);
};

const VapiPluginRemoveForm = ({
	open,
	setOpen,
}: {
	open: boolean;
	setOpen: (value: boolean) => void;
}) => {
	const removePlugin = useMutation(api.private.plugins.remove);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const onSubmit = async () => {
		try {
			setIsSubmitting(true);
			await removePlugin({
				service: "vapi",
			});
			setOpen(false);
			toast.success("Vapi plugin removed");
		} catch (err) {
			logger.error("vapi plugin removal failed", {
				error: describeError(err),
			});
			toast.error("Something went wrong");
		} finally {
			setIsSubmitting(false);
		}
	};
	return (
		<Dialog onOpenChange={setOpen} open={open}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Disable Vapi</DialogTitle>
					<DialogDescription>
						Disconnecting the Vapi plugin stops all voice capabilities.
					</DialogDescription>
				</DialogHeader>
				<DialogFooter className="mt-2">
					<Button variant="outline" onClick={() => setOpen(false)}>
						Cancel
					</Button>
					<Button
						onClick={onSubmit}
						variant="destructive"
						disabled={isSubmitting}
					>
						{isSubmitting ? "Disconnecting..." : "Disconnect"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};

export const VapiView = () => {
	const vapiPlugin = useQuery(api.private.plugins.getOne, {
		service: "vapi",
	});
	const [connectOpen, setConnectOpen] = useState(false);
	const [removeOpen, setRemoveOpen] = useState(false);

	const handleSubmit = () => {
		if (vapiPlugin) {
			setRemoveOpen(true);
		} else {
			setConnectOpen(true);
		}
	};

	return (
		<>
			<VapiPluginForm open={connectOpen} setOpen={setConnectOpen} />
			<VapiPluginRemoveForm open={removeOpen} setOpen={setRemoveOpen} />

			<div className="min-h-screen w-full bg-canvas p-6 md:p-12">
				<div className="mx-auto w-full max-w-6xl space-y-10">
					<div className="space-y-2">
						<h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
							Extend your capabilities
						</h1>
						<p className="max-w-md text-base text-ink-subtle">
							Connect third-party services to extend what your agent can do.
						</p>
					</div>

					<Separator className="bg-hairline" />

					<div>
						{vapiPlugin ? (
							<VapiConnectedView onDisconnect={handleSubmit} />
						) : (
							<PluginCard
								onSubmit={handleSubmit}
								isDisabled={vapiPlugin === undefined}
								features={vapiFeatures}
								serviceName="Vapi"
								serviceImage="/vapi.jpg"
							/>
						)}
					</div>
				</div>
			</div>
		</>
	);
};
