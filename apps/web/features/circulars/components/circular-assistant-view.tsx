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
	Switch,
	Textarea,
} from "@workspace/ui";
import { useAction } from "convex/react";
import Link from "next/link";
import { type ChangeEvent, useState } from "react";

type Faq = { question: string; answer: string };

type Step = "upload" | "review" | "approving" | "complete";

const errorMessage = (error: unknown): string =>
	error instanceof Error ? error.message : "Something went wrong";

export const CircularAssistantView = () => {
	const proposeFaqs = useAction(api.private.circularAssistant.proposeFaqs);
	const approveFaqs = useAction(api.private.circularAssistant.approveFaqs);

	const [step, setStep] = useState<Step>("upload");
	const [file, setFile] = useState<File | null>(null);
	const [sourceText, setSourceText] = useState("");
	const [faqs, setFaqs] = useState<Faq[]>([]);
	const [isGenerating, setIsGenerating] = useState(false);
	const [isApproving, setIsApproving] = useState(false);
	const [isPublic, setIsPublic] = useState(false);
	const [created, setCreated] = useState(0);
	const [error, setError] = useState<string | null>(null);

	const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
		const next = event.target.files?.[0] ?? null;
		setFile(next);
		setError(null);
	};

	const handleGenerate = async () => {
		if (!file) return;
		setIsGenerating(true);
		setError(null);
		try {
			const bytes = await file.arrayBuffer();
			const result = await proposeFaqs({
				bytes,
				filename: file.name,
				mimeType: file.type || "application/pdf",
			});
			setSourceText(result.text);
			setFaqs(result.faqs);
			setStep("review");
		} catch (err) {
			setError(errorMessage(err));
		} finally {
			setIsGenerating(false);
		}
	};

	const updateFaq = (index: number, field: keyof Faq, value: string) => {
		setFaqs((prev) =>
			prev.map((faq, i) => (i === index ? { ...faq, [field]: value } : faq)),
		);
	};

	const removeFaq = (index: number) => {
		setFaqs((prev) => prev.filter((_, i) => i !== index));
	};

	const addFaq = () => {
		setFaqs((prev) => [...prev, { question: "", answer: "" }]);
	};

	const handleApprove = async () => {
		setIsApproving(true);
		setError(null);
		setStep("approving");
		try {
			const result = await approveFaqs({ faqs, isPublic });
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
	};

	return (
		<div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6 md:p-12">
			<div className="space-y-2">
				<h1 className="text-3xl font-bold tracking-tight">
					Circular Assistant
				</h1>
				<p className="text-muted-foreground">
					Upload a circular or notice PDF. Review the proposed FAQs, edit them,
					and approve to add them to your knowledge base in every supported
					language.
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
						<Button onClick={handleGenerate} disabled={!file || isGenerating}>
							{isGenerating ? "Extracting…" : "Propose FAQs"}
						</Button>
					</CardContent>
				</Card>
			)}

			{step === "review" && (
				<div className="space-y-4">
					<div className="flex items-center justify-between">
						<h2 className="text-xl font-semibold">Review proposed FAQs</h2>
						<Button variant="outline" onClick={addFaq}>
							Add FAQ
						</Button>
					</div>

					{faqs.length === 0 && (
						<p className="text-sm text-muted-foreground">
							No FAQs proposed. Add one manually before approving.
						</p>
					)}

					{faqs.map((faq, index) => (
						<Card key={`${faq.question}::${faq.answer}`}>
							<CardContent className="space-y-3 pt-6">
								<div className="space-y-1">
									<Label htmlFor={`q-${index}`}>Question</Label>
									<Textarea
										id={`q-${index}`}
										value={faq.question}
										onChange={(e) =>
											updateFaq(index, "question", e.target.value)
										}
									/>
								</div>
								<div className="space-y-1">
									<Label htmlFor={`a-${index}`}>Answer</Label>
									<Textarea
										id={`a-${index}`}
										value={faq.answer}
										onChange={(e) => updateFaq(index, "answer", e.target.value)}
									/>
								</div>
								<Button
									variant="destructive"
									size="sm"
									onClick={() => removeFaq(index)}
								>
									Remove
								</Button>
							</CardContent>
						</Card>
					))}

					<div className="flex items-center justify-between gap-4 rounded-md border p-4">
						<div className="space-y-1">
							<Label htmlFor="is-public">Publicly searchable</Label>
							<p className="text-xs text-muted-foreground">
								Allow the public help center to search these FAQs.
							</p>
						</div>
						<Switch
							checked={isPublic}
							id="is-public"
							onCheckedChange={setIsPublic}
						/>
					</div>

					<div className="flex items-center gap-3">
						<Button
							onClick={handleApprove}
							disabled={faqs.length === 0 || isApproving}
						>
							Approve {faqs.length}
						</Button>
						<Button variant="outline" onClick={handleReset}>
							Start over
						</Button>
					</div>

					{sourceText && (
						<details className="text-sm text-muted-foreground">
							<summary>Extracted source text</summary>
							<pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap rounded-md border p-3 text-xs">
								{sourceText}
							</pre>
						</details>
					)}
				</div>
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
