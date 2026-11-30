export function setCookie(name: string, value: string, maxAge: number) {
	// biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API is not available in Firefox, so cross-browser sidebar persistence requires a direct cookie write.
	document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}`;
}
