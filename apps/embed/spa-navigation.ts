export const createSpaNavigationHook = (
	onNavigate: () => void,
): (() => void) => {
	const historyRef = window.history;
	const savedPushState = historyRef.pushState;
	const savedReplaceState = historyRef.replaceState;

	const patchedPushState = function patchedPushState(
		this: History,
		...args: Parameters<History["pushState"]>
	) {
		const result = savedPushState.apply(this, args);
		onNavigate();
		return result;
	};

	const patchedReplaceState = function patchedReplaceState(
		this: History,
		...args: Parameters<History["replaceState"]>
	) {
		const result = savedReplaceState.apply(this, args);
		onNavigate();
		return result;
	};

	historyRef.pushState = patchedPushState;
	historyRef.replaceState = patchedReplaceState;

	return () => {
		if (historyRef.pushState === patchedPushState) {
			historyRef.pushState = savedPushState;
		}
		if (historyRef.replaceState === patchedReplaceState) {
			historyRef.replaceState = savedReplaceState;
		}
	};
};
