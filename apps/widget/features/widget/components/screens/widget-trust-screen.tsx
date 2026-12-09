"use client";

import { Button } from "@workspace/ui";
import { useAtomValue, useSetAtom } from "jotai";
import { ArrowLeft, Check, Lock, ShieldCheck, Users, X } from "lucide-react";
import {
	contactSessionIdAtomFamily,
	organizationIdAtom,
	screenAtom,
	trustReturnScreenAtom,
} from "../../atoms/widget-atoms";
import { WidgetFooter } from "../widget-footer";
import { WidgetHeader } from "../widget-header";
import { WidgetPrivacyControls } from "../widget-privacy-controls";

const canAnswer = [
	"Questions grounded in this organization's published knowledge base, FAQs, and configured rule cards.",
	"Routine policy, process, how-to, and deadline questions covered by those sources.",
	"Answers with source citations, so you can check where each detail came from.",
];

const cannotAnswer = [
	"Private account data that is not in the published documents.",
	"Binding legal, medical, or financial decisions. Askly shares information, not professional advice.",
	"Topics outside the verified knowledge base. If it is unsure, or strict grounded mode is on, it says so instead of guessing.",
];

const TrustList = ({
	items,
	tone,
}: {
	items: string[];
	tone: "can" | "cannot";
}) => (
	<ul className="flex flex-col gap-2">
		{items.map((item) => (
			<li className="flex items-start gap-2" key={item}>
				{tone === "can" ? (
					<Check className="mt-0.5 size-4 shrink-0 text-success" />
				) : (
					<X className="mt-0.5 size-4 shrink-0 text-destructive" />
				)}
				<span className="text-sm leading-relaxed text-ink-muted">{item}</span>
			</li>
		))}
	</ul>
);

export const WidgetTrustScreen = () => {
	const setScreen = useSetAtom(screenAtom);
	const returnScreen = useAtomValue(trustReturnScreenAtom);
	const organizationId = useAtomValue(organizationIdAtom);
	const contactSessionId = useAtomValue(
		contactSessionIdAtomFamily(organizationId || ""),
	);

	return (
		<div className="flex h-full flex-col bg-surface-1">
			<WidgetHeader className="px-4 py-4">
				<div className="flex items-center gap-x-3">
					<Button
						aria-label="Back"
						className="size-10 rounded-full text-ink-muted hover:bg-surface-2 hover:text-foreground"
						onClick={() => setScreen(returnScreen)}
						size="icon"
						type="button"
						variant="ghost"
					>
						<ArrowLeft className="size-4" />
					</Button>
					<ShieldCheck className="size-5 text-ink-muted" />
					<h1 className="text-base font-semibold text-foreground">
						How Askly answers
					</h1>
				</div>
			</WidgetHeader>
			<div className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 py-5">
				<p className="text-sm leading-relaxed text-ink-muted">
					Askly is a support assistant for this organization. It answers from
					the knowledge you publish and is honest about what it does not know.
				</p>
				<section
					aria-labelledby="trust-can-heading"
					className="flex flex-col gap-2"
				>
					<h2
						className="text-sm font-semibold text-foreground"
						id="trust-can-heading"
					>
						What Askly can answer
					</h2>
					<TrustList items={canAnswer} tone="can" />
				</section>
				<section
					aria-labelledby="trust-cannot-heading"
					className="flex flex-col gap-2"
				>
					<h2
						className="text-sm font-semibold text-foreground"
						id="trust-cannot-heading"
					>
						What Askly can't answer
					</h2>
					<TrustList items={cannotAnswer} tone="cannot" />
				</section>
				<section
					aria-labelledby="trust-handoff-heading"
					className="flex flex-col gap-2"
				>
					<h2
						className="flex items-center gap-2 text-sm font-semibold text-foreground"
						id="trust-handoff-heading"
					>
						<Users className="size-4 text-ink-subtle" />
						Human handoff
					</h2>
					<p className="text-sm leading-relaxed text-ink-muted">
						When Askly is unsure or a question falls outside its sources, it
						offers a handoff to a human agent. The conversation carries over, so
						you do not have to repeat yourself.
					</p>
				</section>
				<section
					aria-labelledby="trust-privacy-heading"
					className="flex flex-col gap-2"
				>
					<h2
						className="flex items-center gap-2 text-sm font-semibold text-foreground"
						id="trust-privacy-heading"
					>
						<Lock className="size-4 text-ink-subtle" />
						Your privacy
					</h2>
					<p className="text-sm leading-relaxed text-ink-muted">
						You can export or delete your chat data with the privacy controls
						below. These control your conversation data, not the published
						knowledge Askly answers from.
					</p>
					{!contactSessionId && (
						<p className="text-xs text-ink-subtle">
							Privacy controls appear once you start a conversation.
						</p>
					)}
				</section>
			</div>
			{contactSessionId && (
				<WidgetPrivacyControls contactSessionId={contactSessionId} />
			)}
			<WidgetFooter />
		</div>
	);
};
