const SIGNALS = ["citations", "refusal", "language"];

export const render = (results, warnings) => {
	const failed = results.filter((result) => !result.ok).length;
	const lines = [
		`Askly eval: ${results.length} case(s), ${results.length - failed} passed, ${failed} failed`,
	];
	for (const result of results) {
		lines.push(
			`  ${result.ok ? "PASS" : "FAIL"} ${result.id} [${result.language}]`,
		);
		for (const name of SIGNALS) {
			const check = result.checks[name];
			lines.push(`    ${name}: ${check.ok ? "ok" : "FAIL"} - ${check.detail}`);
		}
	}
	for (const name of SIGNALS) {
		const passed = results.filter((result) => result.checks[name].ok).length;
		lines.push(`Signal ${name}: ${passed}/${results.length}`);
	}
	for (const warning of warnings) lines.push(`WARN ${warning}`);
	return `${lines.join("\n")}\n`;
};
