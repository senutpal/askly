export const verifyMetaSubscription = (
	verifyToken: string | undefined,
	req: Request,
): Response => {
	const url = new URL(req.url);
	const mode = url.searchParams.get("hub.mode");
	const token = url.searchParams.get("hub.verify_token");
	const challenge = url.searchParams.get("hub.challenge");

	if (mode === "subscribe" && token && token === verifyToken) {
		return new Response(challenge ?? "", { status: 200 });
	}

	return new Response("Forbidden", { status: 403 });
};
