"use client";

import {
	AIMessage,
	AIMessageContent,
	type AnswerCitation,
	type AnswerConsistency,
	Button,
	DiceBearAvatar,
	GroundedAnswer,
} from "@workspace/ui";
import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import type { AnswerRating } from "@/features/widget/hooks/use-widget-csat";
import { type PedagogyMode, WidgetAnswerChips } from "./widget-answer-chips";
import { WidgetCsatAnswer } from "./widget-csat-answer";

interface Props {
	from: "user" | "assistant";
	text: string;
	citations?: AnswerCitation[];
	consistency?: AnswerConsistency | null;
	isLoading?: boolean;
	isSending?: boolean;
	answerId?: string;
	author?: string;
	rating?: AnswerRating;
	onRate?: (value: AnswerRating) => void;
	onPedagogy?: (mode: PedagogyMode) => void;
	pedagogyDisabled?: boolean;
}

export const WidgetChatMessage = ({
	from,
	text,
	citations = [],
	consistency = null,
	isLoading = false,
	isSending = false,
	answerId,
	author,
	rating,
	onRate,
	onPedagogy,
	pedagogyDisabled = false,
}: Props) => {
	const [copied, setCopied] = useState(false);

	useEffect(() => {
		if (!copied) {
			return;
		}
		const timer = setTimeout(() => setCopied(false), 2000);
		return () => clearTimeout(timer);
	}, [copied]);

	const handleCopy = async () => {
		try {
			await navigator.clipboard.writeText(text);
			setCopied(true);
		} catch {
			setCopied(false);
		}
	};

	const contentClassName =
		from === "user"
			? "bg-[var(--widget-primary,#000)] text-[var(--widget-primary-text,#fff)] rounded-2xl rounded-tr-sm px-4 py-2.5 shadow-sm text-[15px] leading-relaxed group-[.is-user]:bg-none"
			: "bg-[var(--widget-surface,#f3f4f6)] text-[var(--widget-text,#111827)] rounded-2xl rounded-tl-sm px-4 py-2.5 text-[15px] leading-relaxed";

	const answerContent = (
		<AIMessageContent className={contentClassName}>
			{isLoading ? (
				// biome-ignore lint/a11y/useSemanticElements: role="status" is the correct live-region semantics for a typing indicator; <output> is for form results
				<div
					role="status"
					aria-live="polite"
					aria-label="Askly is typing"
					className="flex items-center gap-2 text-gray-500 text-xs"
				>
					<span>Askly is typing</span>
					<span aria-hidden="true" className="flex space-x-1">
						<span className="w-1.5 h-1.5 bg-current rounded-full animate-bounce [animation-delay:-0.3s]" />
						<span className="w-1.5 h-1.5 bg-current rounded-full animate-bounce [animation-delay:-0.15s]" />
						<span className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" />
					</span>
				</div>
			) : (
				<GroundedAnswer
					citations={from === "assistant" ? citations : []}
					consistency={from === "assistant" ? consistency : null}
					text={text}
				/>
			)}
		</AIMessageContent>
	);

	return (
		<AIMessage from={from} className={`gap-3 ${isSending ? "opacity-70" : ""}`}>
			{from === "assistant" ? (
				<>
					<div className="flex w-full max-w-[80%] flex-col gap-1">
						{author && (
							<span className="px-1 text-[11px] font-medium text-gray-500">
								{author}
							</span>
						)}
						{answerContent}
						{!isLoading && onPedagogy && !author && (
							<WidgetAnswerChips
								disabled={pedagogyDisabled}
								onSelect={onPedagogy}
							/>
						)}
					</div>
					<div className="mt-1 flex items-center gap-1">
						{!isLoading && (
							<Button
								type="button"
								variant="ghost"
								size="icon"
								onClick={handleCopy}
								aria-label={copied ? "Copied message" : "Copy message"}
								className="h-8 w-8 rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-700"
							>
								{copied ? (
									<Check className="size-3.5" />
								) : (
									<Copy className="size-3.5" />
								)}
							</Button>
						)}
						{answerId && !isLoading && onRate && !author && (
							<WidgetCsatAnswer onRate={onRate} value={rating} />
						)}
						<DiceBearAvatar
							imageUrl="/logo.svg"
							seed="assistant"
							size={32}
							className="h-8 w-8 rounded-full bg-gray-100 ring-2 ring-white"
						/>
					</div>
				</>
			) : (
				answerContent
			)}
		</AIMessage>
	);
};
