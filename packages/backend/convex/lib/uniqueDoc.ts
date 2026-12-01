import { appError, ErrorCodes } from "./errors";

type UniqueQuery<T> = {
	take: (n: number) => Promise<T[]>;
};

export const uniqueDoc = async <T>(
	query: UniqueQuery<T>,
): Promise<T | null> => {
	const results = await query.take(2);

	if (results.length > 1) {
		throw appError(
			ErrorCodes.CONFLICT,
			"Multiple records matched a unique key.",
		);
	}

	return results[0] ?? null;
};
