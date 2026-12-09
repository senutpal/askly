"use client";

import { useOrganization } from "@clerk/nextjs";
import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	Input,
	Label,
	Separator,
} from "@workspace/ui";
import { Check, Copy, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { INTEGRATIONS, type IntegrationId } from "../../constants";
import { createScript } from "../../utils";
import { IntegrationCard } from "../integration-card";

interface IntegrationDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	snippet: string;
	integration: IntegrationId;
}

export const IntegrationsView = () => {
	const [dialogOpen, setDialogOpen] = useState(false);
	const [selectedSnippet, setSelectedSnippet] = useState("");
	const [selectedIntegration, setSelectedIntegration] =
		useState<IntegrationId | null>(null);
	const [searchQuery, setSearchQuery] = useState("");

	const { organization } = useOrganization();

	const handleIntegrationClick = (integrationId: IntegrationId) => {
		if (!organization) {
			toast.error("Organization ID not found");
			return;
		}

		setSelectedIntegration(integrationId);
		const snippet = createScript(integrationId, organization.id);
		setSelectedSnippet(snippet);
		setDialogOpen(true);
	};

	const handleCopyOrg = async () => {
		try {
			if (!organization?.id) {
				toast.error("Organization ID not found");
				return;
			}
			await navigator.clipboard.writeText(organization.id);
			toast.success("Copied organization ID");
		} catch {
			toast.error("Failed to copy");
		}
	};

	const filteredIntegrations = INTEGRATIONS.filter((integration) =>
		integration.title.toLowerCase().includes(searchQuery.toLowerCase()),
	);

	return (
		<>
			{selectedIntegration && (
				<IntegrationDialog
					open={dialogOpen}
					onOpenChange={setDialogOpen}
					snippet={selectedSnippet}
					integration={selectedIntegration}
				/>
			)}

			<div className="min-h-screen w-full bg-canvas p-6 md:p-12">
				<div className="mx-auto w-full max-w-6xl space-y-10">
					<div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
						<div className="space-y-2">
							<h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
								Integrations
							</h1>
							<p className="max-w-md text-base text-ink-subtle">
								Connect your agent to the platforms and tools you already use.
							</p>
						</div>

						<div className="w-full max-w-md rounded-xl border border-hairline bg-surface-1 p-5">
							<Label className="mb-2 block text-xs font-medium uppercase tracking-wider text-ink-subtle">
								Organization ID
							</Label>
							<div className="flex items-center gap-2 rounded-lg border border-hairline bg-surface-2 p-1.5 pl-3 transition-[border-color,box-shadow] focus-within:border-hairline-strong">
								<code className="flex-1 truncate font-mono text-sm tabular-nums">
									{organization?.id || "Loading..."}
								</code>
								<Button
									size="sm"
									variant="ghost"
									className="h-8 gap-1.5"
									onClick={handleCopyOrg}
								>
									<Copy className="size-3.5" aria-hidden="true" />
									Copy
								</Button>
							</div>
						</div>
					</div>

					<Separator className="bg-hairline" />

					<div className="space-y-6">
						<div className="relative max-w-md">
							<Search
								aria-hidden="true"
								className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
							/>
							<Input
								placeholder="Search integrations"
								className="h-11 pl-9"
								value={searchQuery}
								onChange={(e) => setSearchQuery(e.target.value)}
							/>
						</div>

						<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
							{filteredIntegrations.map((integration, index) => (
								<IntegrationCard
									key={integration.id}
									{...integration}
									index={index}
									onClick={() => handleIntegrationClick(integration.id)}
								/>
							))}
						</div>

						{filteredIntegrations.length === 0 && (
							<div className="flex h-56 flex-col items-center justify-center gap-3 text-center text-ink-subtle">
								<Search className="size-10 opacity-30" aria-hidden="true" />
								<p>No integrations match "{searchQuery}"</p>
							</div>
						)}
					</div>
				</div>
			</div>
		</>
	);
};

const IntegrationDialog = ({
	open,
	onOpenChange,
	snippet,
	integration,
}: IntegrationDialogProps) => {
	const steps =
		INTEGRATIONS.find((i) => i.id === integration)?.installSteps ?? [];
	const [copied, setCopied] = useState(false);

	const copySnippet = async () => {
		try {
			await navigator.clipboard.writeText(snippet);
			setCopied(true);
			toast.success("Snippet copied");
			setTimeout(() => setCopied(false), 2000);
		} catch {
			toast.error("Failed to copy snippet");
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-2xl">
				<div className="border-b border-hairline bg-surface-2 px-6 py-5">
					<DialogHeader>
						<DialogTitle className="flex flex-wrap items-center gap-2">
							Install on
							<span className="text-link-accent">
								{INTEGRATIONS.find((i) => i.id === integration)?.title}
							</span>
						</DialogTitle>
						<DialogDescription>
							Follow the platform-specific instructions below to get started.
						</DialogDescription>
					</DialogHeader>
				</div>

				<div className="space-y-5 p-6">
					{steps.map((step, idx) => (
						<div key={step} className="space-y-3">
							<div className="flex items-start gap-3">
								<div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-3 text-xs font-medium tabular-nums text-ink-muted">
									{idx + 1}
								</div>
								<p className="text-sm leading-relaxed text-ink-muted">{step}</p>
							</div>
							{idx === 0 && (
								<div className="relative ml-9 overflow-hidden rounded-lg border border-hairline bg-surface-2">
									<div className="absolute right-2 top-2 z-10">
										<Button
											size="sm"
											variant="secondary"
											className="h-8 gap-2"
											onClick={copySnippet}
										>
											{copied ? (
												<Check className="size-3.5 text-success" />
											) : (
												<Copy className="size-3.5" />
											)}
											{copied ? "Copied" : "Copy"}
										</Button>
									</div>
									<pre className="max-h-[300px] overflow-auto p-4 font-mono text-xs text-ink-muted">
										{snippet}
									</pre>
								</div>
							)}
						</div>
					))}
				</div>
			</DialogContent>
		</Dialog>
	);
};
