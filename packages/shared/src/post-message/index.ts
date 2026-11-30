export const ASKLY_MESSAGE_VERSION = 1 as const;

export const ASKLY_MESSAGE_TYPES = [
	"askly:open",
	"askly:close",
	"askly:toggle",
] as const;

export type AsklyMessageType = (typeof ASKLY_MESSAGE_TYPES)[number];

export type AsklyMessage = {
	[TType in AsklyMessageType]: {
		v: typeof ASKLY_MESSAGE_VERSION;
		type: TType;
	};
}[AsklyMessageType];

export const createAsklyMessage = <TType extends AsklyMessageType>(
	type: TType,
): Extract<AsklyMessage, { type: TType }> =>
	({ v: ASKLY_MESSAGE_VERSION, type }) as Extract<
		AsklyMessage,
		{ type: TType }
	>;

export const isAsklyMessage = (data: unknown): data is AsklyMessage => {
	if (typeof data !== "object" || data === null) {
		return false;
	}
	const { v, type } = data as { v?: unknown; type?: unknown };
	return (
		v === ASKLY_MESSAGE_VERSION &&
		typeof type === "string" &&
		(ASKLY_MESSAGE_TYPES as readonly string[]).includes(type)
	);
};
