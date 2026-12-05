export const createSpaNavigationHook = (
	onNavigate: () => void,
): (() => void) => {
	const historyRef = window.history;
	const savedPushState = historyRef.pushState;
	const savedReplaceState = historyRef.replaceState;
	const ownPushState = Boolean(
		Object.getOwnPropertyDescriptor(historyRef, "pushState"),
	);
	const ownReplaceState = Boolean(
		Object.getOwnPropertyDescriptor(historyRef, "replaceState"),
	);
	let title = document.title;
	const observer = new MutationObserver(() => {
		if (document.title !== title) {
			title = document.title;
			onNavigate();
		}
	});
	if (document.head) {
		observer.observe(document.head, {
			childList: true,
			subtree: true,
			characterData: true,
		});
	}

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
		observer.disconnect();
		if (historyRef.pushState === patchedPushState) {
			if (ownPushState) historyRef.pushState = savedPushState;
			else Reflect.deleteProperty(historyRef, "pushState");
		}
		if (historyRef.replaceState === patchedReplaceState) {
			if (ownReplaceState) historyRef.replaceState = savedReplaceState;
			else Reflect.deleteProperty(historyRef, "replaceState");
		}
	};
};
