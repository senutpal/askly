"use client";

import type { SupportedLanguage } from "@workspace/shared/types";
import { Button, Input, Label } from "@workspace/ui";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import type { HelpCenterCopy } from "../config/copy.types";
import { isValidHelpCenterId } from "../config/paths";

const HINT_ID = "help-center-organization-hint";
const ERROR_ID = "help-center-organization-error";

export const OrganizationLookup = ({
	locale,
	copy,
}: {
	locale: SupportedLanguage;
	copy: HelpCenterCopy;
}) => {
	const router = useRouter();
	const [organizationId, setOrganizationId] = useState("");
	const [error, setError] = useState<string | null>(null);

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const value = organizationId.trim();

		if (!isValidHelpCenterId(value)) {
			setError(copy.invalidOrganizationId);
			return;
		}

		setError(null);
		router.push(`/help/${locale}/${encodeURIComponent(value)}`);
	};

	return (
		<form className="space-y-4" onSubmit={handleSubmit}>
			<div className="space-y-2">
				<Label htmlFor="help-center-organization-id">
					{copy.organizationIdLabel}
				</Label>
				<div className="flex flex-col gap-3 sm:flex-row">
					<Input
						aria-describedby={error ? ERROR_ID : HINT_ID}
						aria-invalid={error ? true : undefined}
						autoComplete="off"
						className="h-11 rounded-lg"
						id="help-center-organization-id"
						onChange={(event) => setOrganizationId(event.target.value)}
						placeholder={copy.organizationIdPlaceholder}
						spellCheck={false}
						value={organizationId}
					/>
					<Button className="h-11 shrink-0 rounded-lg px-5" type="submit">
						<Search aria-hidden="true" className="size-4" />
						{copy.openHelpCenter}
					</Button>
				</div>
			</div>
			<p className="text-sm leading-6 text-ink-subtle" id={HINT_ID}>
				{copy.organizationIdHint}
			</p>
			{error ? (
				<p
					className="text-sm font-medium text-destructive"
					id={ERROR_ID}
					role="alert"
				>
					{error}
				</p>
			) : null}
		</form>
	);
};
