type Level = "debug" | "info" | "warn" | "error";

type FieldValue = string | number | boolean | null | undefined;

type Fields = Record<string, FieldValue>;

const rank: Record<Level, number> = {
	debug: 0,
	info: 1,
	warn: 2,
	error: 3,
};

const threshold: Level =
	process.env.NODE_ENV === "production" ? "info" : "debug";

const emit = (level: Level, message: string, fields: Fields): void => {
	if (rank[level] < rank[threshold]) {
		return;
	}

	const line = JSON.stringify({
		level,
		message,
		time: new Date().toISOString(),
		fields,
	});

	if (level === "error") {
		console.error(line);
		return;
	}

	console.warn(line);
};

const at =
	(level: Level) =>
	(message: string, fields: Fields = {}): void => {
		emit(level, message, fields);
	};

export const describeError = (error: unknown): string =>
	error instanceof Error ? error.message : String(error);

export const logger = {
	debug: at("debug"),
	info: at("info"),
	warn: at("warn"),
	error: at("error"),
};
