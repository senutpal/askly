import type { AsklyPageContext } from "@workspace/shared/post-message";

export const currentPageContext = (): AsklyPageContext => ({
	pageUrl: window.location.href,
	pageTitle: document.title,
});
