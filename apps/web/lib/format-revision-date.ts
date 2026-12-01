const revisionDateFormatter = new Intl.DateTimeFormat("en-US", {
	month: "short",
	day: "numeric",
	year: "numeric",
	timeZone: "UTC",
});

export const formatRevisionDate = (timestamp: number) =>
	revisionDateFormatter.format(new Date(timestamp));
