"use client";

import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@workspace/ui";
import { Bot } from "lucide-react";
import { useVapiAssistants } from "../hooks/use-vapi-data";

export const VapiAssistantsTab = () => {
	const { data: assistants, isLoading } = useVapiAssistants();

	return (
		<div className="border-t border-hairline bg-surface-1">
			<Table>
				<TableHeader>
					<TableRow className="border-hairline hover:bg-transparent">
						<TableHead className="px-5 py-3 text-xs font-medium uppercase tracking-wider text-ink-subtle">
							Assistant
						</TableHead>
						<TableHead className="px-5 py-3 text-xs font-medium uppercase tracking-wider text-ink-subtle">
							Model
						</TableHead>
						<TableHead className="px-5 py-3 text-xs font-medium uppercase tracking-wider text-ink-subtle">
							First Message
						</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{isLoading ? (
						<TableRow className="hover:bg-transparent">
							<TableCell
								colSpan={3}
								className="px-5 py-10 text-center text-ink-subtle"
							>
								Loading assistants
							</TableCell>
						</TableRow>
					) : assistants.length === 0 ? (
						<TableRow className="hover:bg-transparent">
							<TableCell
								colSpan={3}
								className="px-5 py-10 text-center text-ink-subtle"
							>
								No assistants configured
							</TableCell>
						</TableRow>
					) : (
						assistants.map((assistant) => (
							<TableRow
								key={assistant.id}
								className="border-hairline transition-colors hover:bg-surface-2"
							>
								<TableCell className="px-5 py-4">
									<div className="flex items-center gap-3">
										<Bot
											className="size-4 text-ink-subtle"
											aria-hidden="true"
										/>
										<span className="font-mono text-sm">
											{assistant.name || "Unnamed assistant"}
										</span>
									</div>
								</TableCell>
								<TableCell className="px-5 py-4">
									<span className="text-sm text-ink-muted">
										{assistant.model || "Not configured"}
									</span>
								</TableCell>
								<TableCell className="max-w-xs px-5 py-4">
									<p className="truncate text-sm text-ink-subtle">
										{assistant.firstMessage || "No greeting configured"}
									</p>
								</TableCell>
							</TableRow>
						))
					)}
				</TableBody>
			</Table>
		</div>
	);
};
