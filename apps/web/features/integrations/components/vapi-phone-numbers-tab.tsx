"use client";

import {
	cn,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@workspace/ui";
import { AlertCircle, Check, Copy, Smartphone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useVapiPhoneNumbers } from "../hooks/use-vapi-data";

const StatusBadge = ({ status }: { status: string }) => {
	const isActive = status === "active";

	return (
		<span
			className={cn(
				"inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface-2 px-2.5 py-1 text-xs font-medium",
				isActive ? "text-success" : "text-ink-subtle",
			)}
		>
			<span
				aria-hidden="true"
				className={cn(
					"size-1.5 rounded-full",
					isActive ? "bg-success" : "bg-ink-tertiary",
				)}
			/>
			<span className="capitalize">{status || "Unknown"}</span>
		</span>
	);
};

const CopyButton = ({ text }: { text: string }) => {
	const [copied, setCopied] = useState(false);

	const handleCopy = async () => {
		try {
			await navigator.clipboard.writeText(text);
			setCopied(true);
			toast.success("Copied to clipboard");
			setTimeout(() => setCopied(false), 2000);
		} catch {
			toast.error("Failed to copy");
		}
	};

	return (
		<button
			type="button"
			onClick={handleCopy}
			className="relative ml-1 flex size-6 items-center justify-center rounded-md text-ink-subtle transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
			aria-label="Copy phone number"
		>
			<Copy
				className={cn(
					"absolute size-3.5 transition-[opacity,transform] duration-150",
					copied ? "scale-0 opacity-0" : "scale-100 opacity-100",
				)}
			/>
			<Check
				className={cn(
					"absolute size-3.5 text-success transition-[opacity,transform] duration-150",
					copied ? "scale-100 opacity-100" : "scale-0 opacity-0",
				)}
			/>
		</button>
	);
};

export const VapiPhoneNumbersTab = () => {
	const { data: phoneNumbers, isLoading } = useVapiPhoneNumbers();

	return (
		<div className="w-full">
			<div className="overflow-hidden rounded-lg border border-hairline bg-surface-1">
				<Table className="w-full">
					<TableHeader>
						<TableRow className="border-hairline hover:bg-transparent">
							<TableHead className="h-10 px-5 text-xs font-medium uppercase tracking-wider text-ink-subtle">
								Phone Number
							</TableHead>
							<TableHead className="h-10 px-5 text-xs font-medium uppercase tracking-wider text-ink-subtle">
								Label
							</TableHead>
							<TableHead className="h-10 px-5 text-right text-xs font-medium uppercase tracking-wider text-ink-subtle">
								Status
							</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{isLoading ? (
							<TableRow className="border-hairline hover:bg-transparent">
								<TableCell className="px-5 py-4">
									<div className="h-4 w-32 animate-pulse rounded bg-surface-3" />
								</TableCell>
								<TableCell className="px-5 py-4">
									<div className="h-4 w-24 animate-pulse rounded bg-surface-3" />
								</TableCell>
								<TableCell className="px-5 py-4 text-right">
									<div className="ml-auto h-6 w-20 animate-pulse rounded-full bg-surface-3" />
								</TableCell>
							</TableRow>
						) : phoneNumbers.length === 0 ? (
							<TableRow className="hover:bg-transparent">
								<TableCell colSpan={3} className="h-40 text-center">
									<div className="flex flex-col items-center justify-center gap-2 text-ink-subtle">
										<div className="flex size-10 items-center justify-center rounded-full bg-surface-2">
											<AlertCircle className="size-5" aria-hidden="true" />
										</div>
										<p className="text-sm font-medium">No numbers configured</p>
									</div>
								</TableCell>
							</TableRow>
						) : (
							phoneNumbers.map((phone) => (
								<TableRow
									key={phone.id}
									className="border-hairline transition-colors hover:bg-surface-2"
								>
									<TableCell className="px-5 py-4">
										<div className="flex items-center gap-3">
											<div className="flex size-8 items-center justify-center rounded-md border border-hairline bg-surface-2 text-ink-subtle">
												<Smartphone className="size-4" aria-hidden="true" />
											</div>
											<div className="flex items-center">
												<span className="font-mono text-sm font-medium tabular-nums text-foreground">
													{phone.number || "—"}
												</span>
												{phone.number && <CopyButton text={phone.number} />}
											</div>
										</div>
									</TableCell>
									<TableCell className="px-5 py-4">
										<span className="text-sm text-ink-muted">
											{phone.name || "Unnamed"}
										</span>
									</TableCell>
									<TableCell className="px-5 py-4 text-right">
										<div className="flex justify-end">
											<StatusBadge status={phone.status || "unknown"} />
										</div>
									</TableCell>
								</TableRow>
							))
						)}
					</TableBody>
				</Table>
			</div>
		</div>
	);
};
