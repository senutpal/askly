import type { SupportedLanguage } from "@workspace/shared/types";

export const HELP_CENTER_ROOT = "/help";
export const HELP_CENTER_DOCUMENT_LIMIT = 50;

const HELP_CENTER_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

export const isValidHelpCenterId = (value: string): boolean =>
	HELP_CENTER_ID_PATTERN.test(value);

export const helpCenterPath = ({
	locale,
	organizationId,
	entryId,
}: {
	locale: SupportedLanguage;
	organizationId?: string;
	entryId?: string;
}): string => {
	const segments = [HELP_CENTER_ROOT, locale];

	if (organizationId) {
		segments.push(encodeURIComponent(organizationId));
	}

	if (organizationId && entryId) {
		segments.push(encodeURIComponent(entryId));
	}

	return segments.join("/");
};
