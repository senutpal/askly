export const ASKLY_MESSAGE_VERSION = 1 as const;

export const ASKLY_MESSAGE_TYPES = [
	"askly:open",
	"askly:close",
	"askly:toggle",
	"askly:position",
] as const;

export type AsklyMessageType = (typeof ASKLY_MESSAGE_TYPES)[number];

export const WIDGET_POSITIONS = ["bottom-right", "bottom-left"] as const;

export type WidgetPosition = (typeof WIDGET_POSITIONS)[number];

export const isWidgetPosition = (value: unknown): value is WidgetPosition =>
	typeof value === "string" &&
	(WIDGET_POSITIONS as readonly string[]).includes(value);

export type AsklyMessage = {
	[TType in AsklyMessageType]: {
		v: typeof ASKLY_MESSAGE_VERSION;
		type: TType;
		challengeToken?: string;
		position?: WidgetPosition;
	};
}[AsklyMessageType];

export const createAsklyMessage = <TType extends AsklyMessageType>(
	type: TType,
	challengeToken?: string,
	position?: WidgetPosition,
): Extract<AsklyMessage, { type: TType }> =>
	({
		v: ASKLY_MESSAGE_VERSION,
		type,
		...(challengeToken ? { challengeToken } : {}),
		...(position ? { position } : {}),
	}) as Extract<AsklyMessage, { type: TType }>;

export const isAsklyMessage = (data: unknown): data is AsklyMessage => {
	if (typeof data !== "object" || data === null) {
		return false;
	}
	const { v, type, challengeToken, position } = data as {
		v?: unknown;
		type?: unknown;
		challengeToken?: unknown;
		position?: unknown;
	};
	return (
		v === ASKLY_MESSAGE_VERSION &&
		typeof type === "string" &&
		(ASKLY_MESSAGE_TYPES as readonly string[]).includes(type) &&
		(challengeToken === undefined || typeof challengeToken === "string") &&
		(position === undefined || isWidgetPosition(position))
	);
};
