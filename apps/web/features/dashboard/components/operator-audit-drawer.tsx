"use client";

import type { Id } from "@workspace/backend/types";
import {
	Button,
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerTitle,
	DrawerTrigger,
	getAnswerCitations,
	getAnswerConsistency,
} from "@workspace/ui";
import { ShieldCheckIcon } from "lucide-react";
import {
	formatConfidence,
	OperatorAuditCitation,
} from "./operator-audit-citation";
import { OperatorCorrectionForm } from "./operator-correction-form";
import { OperatorCorrectionHistory } from "./operator-correction-history";

const formatTime = (timestamp: number | undefined): string =>
	typeof timestamp === "number" && timestamp > 0
		? new Date(timestamp).toLocaleString()
		: "unknown";

export const OperatorAuditDrawer = ({
	conversationId,
	messageId,
	text,
	parts,
	createdAt,
}: {
	conversationId: Id<"conversations">;
	messageId: string;
	text: string;
	parts: readonly unknown[];
	createdAt: number;
}) => {
	const citations = getAnswerCitations(parts);
	const consistency = getAnswerConsistency(parts);
	const retrievedChunks = citations.filter(
		(citation) => (citation.chunk ?? citation.snippet).length > 0,
	);

	return (
		<Drawer direction="right">
			<DrawerTrigger asChild>
				<Button
					aria-label="Fix this answer"
					size="sm"
					variant="ghost"
					type="button"
				>
					<ShieldCheckIcon />
					Fix this answer
				</Button>
			</DrawerTrigger>
			<DrawerContent aria-label="Operator audit" className="sm:max-w-md">
				<DrawerHeader>
					<DrawerTitle>Operator audit</DrawerTitle>
					<DrawerDescription>
						Retrieved sources, consistency, and correction history for this
						answer.
					</DrawerDescription>
				</DrawerHeader>

				<div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4 text-sm">
					<section className="flex flex-col gap-1">
						<h3 className="font-medium">Current answer</h3>
						<p className="whitespace-pre-wrap text-muted-foreground">{text}</p>
						<span className="text-xs text-muted-foreground">
							Answered {formatTime(createdAt)}
						</span>
					</section>

					<section className="flex flex-col gap-1">
						<h3 className="font-medium">Retrieval confidence</h3>
						<p className="text-xs text-muted-foreground">
							Retrieval confidence reflects the embedding match score from
							knowledge search; it is not model self-report. “unknown” means no
							retrieval score was recorded.
						</p>
						{citations.length === 0 ? (
							<p className="text-muted-foreground">No retrieved sources.</p>
						) : (
							<ul className="flex flex-col gap-1">
								{citations.map((citation) => (
									<li className="flex justify-between gap-2" key={citation.id}>
										<span className="truncate">{citation.title}</span>
										<span className="font-mono">
											{formatConfidence(citation.confidence ?? null)}
										</span>
									</li>
								))}
							</ul>
						)}
					</section>

					<section className="flex flex-col gap-1">
						<h3 className="font-medium">Retrieved chunks</h3>
						{retrievedChunks.length === 0 ? (
							<p className="text-muted-foreground">No retrieved chunks.</p>
						) : (
							<ul className="flex flex-col gap-2">
								{retrievedChunks.map((citation) => (
									<li
										className="rounded-md border border-border p-2 text-muted-foreground"
										key={`chunk-${citation.id}`}
									>
										<span className="font-medium text-foreground">
											{citation.title}
										</span>
										<p className="mt-1 whitespace-pre-wrap">
											{citation.chunk ?? citation.snippet}
										</p>
									</li>
								))}
							</ul>
						)}
					</section>

					<section className="flex flex-col gap-1">
						<h3 className="font-medium">Citations</h3>
						{citations.length === 0 ? (
							<p className="text-muted-foreground">No citations.</p>
						) : (
							<ul className="flex flex-col gap-2">
								{citations.map((citation) => (
									<OperatorAuditCitation
										citation={citation}
										key={citation.id}
									/>
								))}
							</ul>
						)}
					</section>

					<section className="flex flex-col gap-1">
						<h3 className="font-medium">
							Original answer consistency &amp; freshness
						</h3>
						<p className="text-xs text-muted-foreground">
							These fields describe the original generated answer, not the
							corrected current answer. Citation provenance remains separate.
						</p>
						{consistency ? (
							<div className="grid grid-cols-2 gap-1 text-muted-foreground">
								<span>Original conflicts detected</span>
								<span>{consistency.conflictDetected ? "yes" : "no"}</span>
								<span>Original last verified</span>
								<span>{formatTime(consistency.lastVerified)}</span>
								<span>Original fingerprint version</span>
								<span>{consistency.fingerprintVersion}</span>
								<span>Original answer fingerprint</span>
								<span className="truncate font-mono">
									{consistency.answerFingerprint}
								</span>
								<span>Original source links OK</span>
								<span>{consistency.sourceLinkHealth.ok}</span>
								<span>Original source links broken</span>
								<span>{consistency.sourceLinkHealth.broken}</span>
								<span>Original source links unknown</span>
								<span>{consistency.sourceLinkHealth.unknown}</span>
							</div>
						) : (
							<p className="text-muted-foreground">
								No consistency metadata recorded.
							</p>
						)}
					</section>

					<section className="flex flex-col gap-1">
						<h3 className="font-medium">Correction history</h3>
						<OperatorCorrectionHistory messageId={messageId} />
					</section>

					<OperatorCorrectionForm
						conversationId={conversationId}
						messageId={messageId}
						text={text}
					/>
				</div>

				<DrawerFooter>
					<DrawerClose asChild>
						<Button type="button" variant="outline">
							Close
						</Button>
					</DrawerClose>
				</DrawerFooter>
			</DrawerContent>
		</Drawer>
	);
};
