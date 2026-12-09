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
import type React from "react";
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

const SectionHeading = ({ children }: { children: React.ReactNode }) => (
	<h3 className="text-sm font-semibold text-foreground">{children}</h3>
);

const DrawerSection = ({ children }: { children: React.ReactNode }) => (
	<section className="flex flex-col gap-2 border-b border-hairline px-5 py-4 last:border-b-0">
		{children}
	</section>
);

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
					className="active:bg-surface-3"
					size="sm"
					type="button"
					variant="ghost"
				>
					<ShieldCheckIcon />
					Fix this answer
				</Button>
			</DrawerTrigger>
			<DrawerContent
				aria-label="Operator audit"
				className="border-l border-hairline bg-surface-1 sm:max-w-md"
			>
				<DrawerHeader className="border-b border-hairline px-5 py-4">
					<DrawerTitle className="text-base font-semibold tracking-tight">
						Operator audit
					</DrawerTitle>
					<DrawerDescription className="text-sm text-ink-subtle">
						Retrieved sources, consistency, and correction history for this
						answer.
					</DrawerDescription>
				</DrawerHeader>

				<div className="flex flex-1 flex-col overflow-y-auto">
					<DrawerSection>
						<SectionHeading>Current answer</SectionHeading>
						<p className="whitespace-pre-wrap text-sm leading-6 text-ink-muted">
							{text}
						</p>
						<span className="text-xs tabular-nums text-ink-subtle">
							Answered {formatTime(createdAt)}
						</span>
					</DrawerSection>

					<DrawerSection>
						<SectionHeading>Retrieval confidence</SectionHeading>
						<p className="text-xs leading-5 text-ink-subtle">
							Retrieval confidence reflects the embedding match score from
							knowledge search; it is not model self-report. “unknown” means no
							retrieval score was recorded.
						</p>
						{citations.length === 0 ? (
							<p className="text-sm text-ink-subtle">No retrieved sources.</p>
						) : (
							<ul className="divide-y divide-hairline rounded-md border border-hairline bg-surface-2">
								{citations.map((citation) => (
									<li
										className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
										key={citation.id}
									>
										<span className="truncate text-ink-muted">
											{citation.title}
										</span>
										<span className="shrink-0 font-mono tabular-nums text-ink-subtle">
											{formatConfidence(citation.confidence ?? null)}
										</span>
									</li>
								))}
							</ul>
						)}
					</DrawerSection>

					<DrawerSection>
						<SectionHeading>Retrieved chunks</SectionHeading>
						{retrievedChunks.length === 0 ? (
							<p className="text-sm text-ink-subtle">No retrieved chunks.</p>
						) : (
							<ul className="flex flex-col gap-2">
								{retrievedChunks.map((citation) => (
									<li
										className="rounded-md border border-hairline bg-surface-2 p-3"
										key={`chunk-${citation.id}`}
									>
										<span className="text-xs font-medium text-foreground">
											{citation.title}
										</span>
										<p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-ink-muted">
											{citation.chunk ?? citation.snippet}
										</p>
									</li>
								))}
							</ul>
						)}
					</DrawerSection>

					<DrawerSection>
						<SectionHeading>Citations</SectionHeading>
						{citations.length === 0 ? (
							<p className="text-sm text-ink-subtle">No citations.</p>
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
					</DrawerSection>

					<DrawerSection>
						<SectionHeading>
							Original answer consistency &amp; freshness
						</SectionHeading>
						<p className="text-xs leading-5 text-ink-subtle">
							These fields describe the original generated answer, not the
							corrected current answer. Citation provenance remains separate.
						</p>
						{consistency ? (
							<div className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1.5 text-xs">
								<span className="text-ink-subtle">
									Original conflicts detected
								</span>
								<span className="text-right text-ink-muted">
									{consistency.conflictDetected ? "Yes" : "No"}
								</span>
								<span className="text-ink-subtle">Original last verified</span>
								<span className="text-right tabular-nums text-ink-muted">
									{formatTime(consistency.lastVerified)}
								</span>
								<span className="text-ink-subtle">
									Original fingerprint version
								</span>
								<span className="text-right tabular-nums text-ink-muted">
									{consistency.fingerprintVersion}
								</span>
								<span className="text-ink-subtle">
									Original answer fingerprint
								</span>
								<span
									className="max-w-[12rem] truncate text-right font-mono text-ink-muted"
									title={consistency.answerFingerprint}
								>
									{consistency.answerFingerprint}
								</span>
								<span className="text-ink-subtle">
									Original source links OK
								</span>
								<span className="text-right tabular-nums text-ink-muted">
									{consistency.sourceLinkHealth.ok}
								</span>
								<span className="text-ink-subtle">
									Original source links broken
								</span>
								<span className="text-right tabular-nums text-ink-muted">
									{consistency.sourceLinkHealth.broken}
								</span>
								<span className="text-ink-subtle">
									Original source links unknown
								</span>
								<span className="text-right tabular-nums text-ink-muted">
									{consistency.sourceLinkHealth.unknown}
								</span>
							</div>
						) : (
							<p className="text-sm text-ink-subtle">
								No consistency metadata recorded.
							</p>
						)}
					</DrawerSection>

					<DrawerSection>
						<SectionHeading>Correction history</SectionHeading>
						<OperatorCorrectionHistory messageId={messageId} />
					</DrawerSection>

					<DrawerSection>
						<OperatorCorrectionForm
							conversationId={conversationId}
							messageId={messageId}
							text={text}
						/>
					</DrawerSection>
				</div>

				<DrawerFooter className="border-t border-hairline bg-surface-1 px-5 py-3">
					<DrawerClose asChild>
						<Button
							className="w-full active:bg-surface-3"
							type="button"
							variant="outline"
						>
							Close
						</Button>
					</DrawerClose>
				</DrawerFooter>
			</DrawerContent>
		</Drawer>
	);
};
