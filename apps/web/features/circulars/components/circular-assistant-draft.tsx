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
			setError("Draft belongs to a different organization.");
			return;
		}
		if (!circularId) {
			setError("Missing circular id.");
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
		<div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6 md:p-12">
			<div className="space-y-2">
				<h1 className="text-3xl font-bold tracking-tight">
					Circular Assistant
				</h1>
				<p className="text-muted-foreground">
					Upload a circular or notice PDF. Review proposed FAQs and approve them
					for your knowledge base in every supported language.
				</p>
			</div>

			{error && (
				<p
					role="alert"
					className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
				>
					{error}
				</p>
			)}

			{step === "upload" && (
				<Card>
					<CardHeader>
						<CardTitle>Upload a circular</CardTitle>
						<CardDescription>
							PDF files up to 10 MB are supported.
						</CardDescription>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="space-y-2">
							<Label htmlFor="circular-pdf">PDF file</Label>
							<Input
								id="circular-pdf"
								type="file"
								accept="application/pdf,.pdf"
								onChange={handleFileChange}
							/>
						</div>
						<Button
							onClick={handleGenerate}
							disabled={!file || isGenerating || !orgId}
						>
							{isGenerating ? "Extracting…" : "Propose FAQs"}
						</Button>
					</CardContent>
				</Card>
			)}

			{step === "review" && (
				<ReviewStep
					faqs={faqs}
					truncated={truncated}
					sourceText={sourceText}
					isPublic={isPublic}
					canApprove={canApprove}
					onAddFaq={addFaq}
					onChangeFaq={updateFaq}
					onRemoveFaq={removeFaq}
					onSetPublic={setIsPublic}
					onApprove={handleApprove}
					onReset={handleReset}
				/>
			)}

			{step === "approving" && (
				<Card>
					<CardContent className="pt-6">
						<p className="text-sm text-muted-foreground">
							Saving FAQs and translations…
						</p>
					</CardContent>
				</Card>
			)}

			{step === "complete" && (
				<Card>
					<CardHeader>
						<CardTitle>FAQs added</CardTitle>
						<CardDescription>
							Added {created} knowledge {created === 1 ? "entry" : "entries"}{" "}
							with translations into every supported language.
						</CardDescription>
					</CardHeader>
					<CardContent className="flex items-center gap-3">
						<Button asChild>
							<Link href="/files">View knowledge base</Link>
						</Button>
						<Button variant="outline" onClick={handleReset}>
							Upload another circular
						</Button>
					</CardContent>
				</Card>
			)}
		</div>
	);
};
