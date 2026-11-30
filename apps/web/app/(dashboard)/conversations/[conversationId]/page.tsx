import type { Id } from "@workspace/backend/types";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ConversationIdView } from "@/features/dashboard/components/views/conversation-id-view";

const conversationIdSchema = z
	.string()
	.regex(/^[A-Za-z0-9][A-Za-z0-9_-]{20,}[A-Za-z0-9]$/);

const Page = async ({
	params,
}: {
	params: Promise<{ conversationId: string }>;
}) => {
	const { conversationId } = await params;

	if (!conversationIdSchema.safeParse(conversationId).success) notFound();

	return (
		<div>
			<ConversationIdView
				conversationId={conversationId as Id<"conversations">}
			/>
		</div>
	);
};

export default Page;
