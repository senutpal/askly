"use client";

import { api } from "@workspace/backend/api";
import {
	Button,
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
	Input,
	Label,
} from "@workspace/ui";
import { useAction } from "convex/react";
import Link from "next/link";
import { type ChangeEvent, useState } from "react";
import {
	createFaqId,
	type FaqDraft,
	type FaqField,
	isFaqComplete,
} from "./faq-draft";
import { ReviewStep } from "./review-step";

type Step = "upload" | "review" | "approving" | "complete";

const errorMessage = (error: unknown): string =>
	error instanceof Error ? error.message : "Something went wrong";

export const CircularAssistantDraft = ({ orgId }: { orgId: string | null }) => {
	const proposeFaqs = useAction(api.private.circularAssistant.proposeFaqs);
	const approveFaqs = useAction(api.private.circularAssistant.approveFaqs);

	const [step, setStep] = useState<Step>("upload");
	const [file, setFile] = useState<File | null>(null);
	const [sourceText, setSourceText] = useState("");
	const [faqs, setFaqs] = useState<FaqDraft[]>([]);
	const [isGenerating, setIsGenerating] = useState(false);
	const [isApproving, setIsApproving] = useState(false);
	const [isPublic, setIsPublic] = useState(false);
	const [created, setCreated] = useState(0);
	const [error, setError] = useState<string | null>(null);
	const [truncated, setTruncated] = useState(false);
	const [circularId, setCircularId] = useState<string | null>(null);
	const [draftOrgId, setDraftOrgId] = useState<string | null>(null);

	const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
		setFile(event.target.files?.[0] ?? null);
		setError(null);
	};

	const handleGenerate = async () => {
		if (!file) return;
		const sourceOrgId = orgId;
		if (!sourceOrgId) {
			setError("Select an organization before using Circular Assistant.");
			return;
		}

		setIsGenerating(true);
		setError(null);
		setTruncated(false);
		try {
			const bytes = await file.arrayBuffer();
			const result = await proposeFaqs({
				bytes,
				filename: file.name,
				mimeType: file.type || "application/pdf",
			});
			if (sourceOrgId !== orgId) return;

			setSourceText(result.text);
			setFaqs(
				result.faqs.map((faq) => ({
					id: createFaqId(),
					question: faq.question,
					answer: faq.answer,
				})),
			);
			setCircularId(result.circularId);
			setDraftOrgId(result.organizationId);
			setTruncated(result.truncated);
			setStep("review");
		} catch (err) {
			setError(errorMessage(err));
		} finally {
			setIsGenerating(false);
		}
	};

	const updateFaq = (id: string, field: FaqField, value: string) => {
		setFaqs((prev) =>
			prev.map((faq) => (faq.id === id ? { ...faq, [field]: value } : faq)),
		);
	};

	const removeFaq = (id: string) => {
		setFaqs((prev) => prev.filter((faq) => faq.id !== id));
	};

	const addFaq = () => {
		setFaqs((prev) => [
			...prev,
			{ id: createFaqId(), question: "", answer: "" },
		]);
	};

	const handleApprove = async () => {
		if (!orgId || !draftOrgId || draftOrgId !== orgId) {
			setError(
				"This draft belongs to another organization. Generate it again.",
			);
			return;
		}
		if (!circularId) {
			setError("The circular is missing. Generate the FAQs again.");
			return;
		}
		if (faqs.length === 0 || faqs.some((faq) => !isFaqComplete(faq))) {
			setError("Every FAQ needs a non-blank question and answer.");
			return;
		}

		const faqsPayload = faqs.map((faq) => ({
			faqId: faq.id,
			question: faq.question.trim(),
			answer: faq.answer.trim(),
		}));

		setIsApproving(true);
		setError(null);
		setStep("approving");
		try {
			const result = await approveFaqs({
				circularId,
				organizationId: draftOrgId,
				faqs: faqsPayload,
				isPublic,
			});
			setCreated(result.created);
			setStep("complete");
		} catch (err) {
			setError(errorMessage(err));
			setStep("review");
		} finally {
			setIsApproving(false);
		}
	};

	const handleReset = () => {
		setStep("upload");
		setFile(null);
		setSourceText("");
		setFaqs([]);
		setIsPublic(false);
		setCreated(0);
		setError(null);
		setTruncated(false);
		setCircularId(null);
		setDraftOrgId(null);
	};

	const hasIncompleteFaqs = faqs.some((faq) => !isFaqComplete(faq));
	const orgMismatch = !orgId || !draftOrgId || draftOrgId !== orgId;
	const canApprove =
		faqs.length > 0 &&
		!hasIncompleteFaqs &&
		!isApproving &&
		!orgMismatch &&
		!!circularId;

	return (
		<div className="min-h-svh w-full bg-canvas text-foreground selection:bg-primary/15 selection:text-foreground">
			<div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
				<div className="space-y-1">
					<h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
						Circular Assistant
					</h1>
					<p className="max-w-2xl text-sm text-ink-subtle">
						Upload a circular or notice PDF. Review the proposed FAQs before
						adding them to your knowledge base.
					</p>
				</div>

				{error && (
					<p
						className="rounded-lg border border-destructive/25 bg-destructive/10 p-3 text-sm text-destructive"
						role="alert"
					>
						{error}
					</p>
				)}

				{step === "upload" && (
					<Card className="border-hairline bg-surface-1 shadow-none">
						<CardHeader className="border-b border-hairline">
							<CardTitle className="text-base font-medium text-foreground">
								Upload a circular
							</CardTitle>
							<CardDescription>
								PDF files up to 10 MB are supported.
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-4">
							<div className="space-y-2">
								<Label htmlFor="circular-pdf">PDF file</Label>
								<Input
									accept="application/pdf,.pdf"
									id="circular-pdf"
									onChange={handleFileChange}
									type="file"
								/>
							</div>
							<Button
								className="w-full sm:w-auto"
								disabled={!file || isGenerating || !orgId}
								onClick={handleGenerate}
							>
								{isGenerating ? "Extracting…" : "Propose FAQs"}
							</Button>
						</CardContent>
					</Card>
				)}

				{step === "review" && (
					<ReviewStep
						canApprove={canApprove}
						faqs={faqs}
						isPublic={isPublic}
						onAddFaq={addFaq}
						onApprove={handleApprove}
						onChangeFaq={updateFaq}
						onRemoveFaq={removeFaq}
						onReset={handleReset}
						onSetPublic={setIsPublic}
						sourceText={sourceText}
						truncated={truncated}
					/>
				)}

				{step === "approving" && (
					<Card className="border-hairline bg-surface-1 shadow-none">
						<CardContent className="space-y-1 pt-6">
							<p className="text-sm font-medium text-foreground">
								Saving FAQs and translations…
							</p>
							<p className="text-sm text-ink-subtle">
								Keep this tab open while the knowledge entries are created.
							</p>
						</CardContent>
					</Card>
				)}

				{step === "complete" && (
					<Card className="border-hairline bg-surface-1 shadow-none">
						<CardHeader className="border-b border-hairline">
							<CardTitle className="text-base font-medium text-foreground">
								FAQs added
							</CardTitle>
							<CardDescription>
								Added{" "}
								<span className="font-medium tabular-nums text-foreground">
									{created}
								</span>{" "}
								knowledge {created === 1 ? "entry" : "entries"} with
								translations into every supported language.
							</CardDescription>
						</CardHeader>
						<CardContent className="flex flex-wrap items-center gap-3">
							<Button asChild>
								<Link href="/files">View knowledge base</Link>
							</Button>
							<Button
								className="active:bg-surface-3"
								onClick={handleReset}
								variant="outline"
							>
								Upload another circular
							</Button>
						</CardContent>
					</Card>
				)}
			</div>
		</div>
	);
};
