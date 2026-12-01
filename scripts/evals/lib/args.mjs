export const parseArgs = (argv, allowed) => {
	const parsed = {};
	for (let i = 0; i < argv.length; i += 1) {
		const arg = argv[i];
		if (arg === "--") continue;
		if (arg === "--help" || arg === "-h") {
			parsed.help = true;
			continue;
		}
		const name = arg.startsWith("--") ? arg.slice(2) : "";
		if (!allowed.includes(name)) throw new Error(`Unknown argument: ${arg}`);
		const value = argv[i + 1];
		if (!value || value.startsWith("--")) {
			throw new Error(`Missing value for ${arg}`);
		}
		parsed[name] = value;
		i += 1;
	}
	return parsed;
};
