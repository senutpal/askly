const REGION_ENV_KEYS = [
	"ASKLY_DATA_REGION",
	"NEXT_PUBLIC_ASKLY_DATA_REGION",
	"DATA_REGION",
	"NEXT_PUBLIC_DATA_REGION",
];

export const resolveDataRegion = (
	source: Record<string, string | undefined>,
): string | null => {
	for (const key of REGION_ENV_KEYS) {
		const value = source[key];
		if (typeof value === "string" && value.trim().length > 0) {
			return value.trim();
		}
	}
	return null;
};
