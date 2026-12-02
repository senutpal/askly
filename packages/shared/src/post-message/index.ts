export const ASKLY_MESSAGE_VERSION = 1 as const;

export const ASKLY_MESSAGE_TYPES = [
	"askly:open",
	"askly:close",
	"askly:toggle",
	"askly:position",
	"askly:page",
] as const;

export type AsklyMessageType = (typeof ASKLY_MESSAGE_TYPES)[number];

export const WIDGET_POSITIONS = ["bottom-right", "bottom-left"] as const;

export type WidgetPosition = (typeof WIDGET_POSITIONS)[number];

export const isWidgetPosition = (value: unknown): value is WidgetPosition =>
	typeof value === "string" &&
	(WIDGET_POSITIONS as readonly string[]).includes(value);

export type AsklyPageContext = {
	pageUrl: string;
	pageTitle: string;
};

export type AsklyMessage = {
	[TType in AsklyMessageType]: {
		v: typeof ASKLY_MESSAGE_VERSION;
		type: TType;
		challengeToken?: string;
		position?: WidgetPosition;
		pageUrl?: string;
		pageTitle?: string;
	};
}[AsklyMessageType];

export const createAsklyMessage = <TType extends AsklyMessageType>(
	type: TType,
	challengeToken?: string,
	position?: WidgetPosition,
	pageUrl?: string,
	pageTitle?: string,
): Extract<AsklyMessage, { type: TType }> =>
	({
		v: ASKLY_MESSAGE_VERSION,
		type,
		...(challengeToken ? { challengeToken } : {}),
		...(position ? { position } : {}),
		...(pageUrl ? { pageUrl } : {}),
		...(pageTitle ? { pageTitle } : {}),
	}) as Extract<AsklyMessage, { type: TType }>;

export const isAsklyMessage = (data: unknown): data is AsklyMessage => {
	if (typeof data !== "object" || data === null) {
		return false;
	}
	const { v, type, challengeToken, position, pageUrl, pageTitle } = data as {
		v?: unknown;
		type?: unknown;
		challengeToken?: unknown;
		position?: unknown;
		pageUrl?: unknown;
		pageTitle?: unknown;
	};
	return (
		v === ASKLY_MESSAGE_VERSION &&
		typeof type === "string" &&
		(ASKLY_MESSAGE_TYPES as readonly string[]).includes(type) &&
		(challengeToken === undefined || typeof challengeToken === "string") &&
		(position === undefined || isWidgetPosition(position)) &&
		(pageUrl === undefined || typeof pageUrl === "string") &&
		(pageTitle === undefined || typeof pageTitle === "string")
	);
};
