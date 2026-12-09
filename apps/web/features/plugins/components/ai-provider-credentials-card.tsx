"use client";

import {
	Badge,
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
	Input,
	Label,
} from "@workspace/ui";
import type { Dispatch, SetStateAction } from "react";

type ProviderDefinition = {
	keyLabel: string;
	keyPlaceholder: string;
	keyUrl: string;
	name: string;
};

type CredentialsCardProps = {
	definition: ProviderDefinition;
	hasStoredKey: boolean | undefined;
	apiKey: string;
	baseUrl: string;
	setApiKey: Dispatch<SetStateAction<string>>;
	setBaseUrl: Dispatch<SetStateAction<string>>;
	resetTestResult: () => void;
};

export const AiProviderCredentialsCard = ({
	definition,
	hasStoredKey,
	apiKey,
	baseUrl,
	setApiKey,
	setBaseUrl,
	resetTestResult,
}: CredentialsCardProps) => (
	<Card>
		<CardHeader>
			<CardTitle>Credentials</CardTitle>
			<CardDescription>
				Keys are encrypted before storage and never sent back to the browser.
			</CardDescription>
		</CardHeader>
		<CardContent className="space-y-5">
			<div className="space-y-2">
				<div className="flex items-center justify-between gap-2">
					<Label htmlFor="ai-api-key">{definition.keyLabel}</Label>
					<Badge
						className={
							hasStoredKey
								? "border-hairline bg-surface-2 text-success"
								: "border-hairline bg-surface-2 text-ink-subtle"
						}
						variant="outline"
					>
						{hasStoredKey ? "Stored" : "Not configured"}
					</Badge>
				</div>
				<Input
					autoComplete="off"
					className="h-11 bg-surface-2"
					id="ai-api-key"
					onChange={(event) => {
						setApiKey(event.target.value);
						resetTestResult();
					}}
					placeholder={
						hasStoredKey
							? "Enter a new key to replace the stored one"
							: definition.keyPlaceholder
					}
					type="password"
					value={apiKey}
				/>
				<p className="text-xs text-ink-subtle">
					Leave blank to keep using the stored key.{" "}
					<a
						className="text-link-accent underline-offset-4 hover:underline"
						href={definition.keyUrl}
						rel="noreferrer"
						target="_blank"
					>
						Get a {definition.name} key
					</a>
				</p>
			</div>

			<div className="space-y-2">
				<Label htmlFor="ai-base-url">Base URL (optional)</Label>
				<Input
					className="h-11 bg-surface-2"
					id="ai-base-url"
					onChange={(event) => {
						setBaseUrl(event.target.value);
						resetTestResult();
					}}
					placeholder={`${definition.name} default endpoint`}
					value={baseUrl}
				/>
				<p className="text-xs text-ink-subtle">
					Only needed for proxies or compatible gateways.
				</p>
			</div>
		</CardContent>
	</Card>
);
