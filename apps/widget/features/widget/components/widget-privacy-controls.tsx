"use client";

import { api } from "@workspace/backend/api";
import type { Id } from "@workspace/backend/types";
import { Button } from "@workspace/ui";
import { useConvex, useMutation } from "convex/react";
import { useAtomValue, useSetAtom } from "jotai";
import { useState } from "react";
import {
	contactSessionIdAtomFamily,
	organizationIdAtom,
	screenAtom,
} from "../atoms/widget-atoms";

interface WidgetPrivacyControlsProps {
	contactSessionId: Id<"contactSessions">;
}

export const WidgetPrivacyControls = ({
	contactSessionId,
}: WidgetPrivacyControlsProps) => {
	const convex = useConvex();
	const organizationId = useAtomValue(organizationIdAtom);
	const setContactSessionId = useSetAtom(
		contactSessionIdAtomFamily(organizationId || ""),
	);
	const setScreen = useSetAtom(screenAtom);
	const requestErasure = useMutation(api.public.contactSessions.requestErasure);
	const [status, setStatus] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	const handleExport = async () => {
		setBusy(true);
		setStatus(null);
		try {
			const result = await convex.query(api.public.contactSessions.exportData, {
				contactSessionId,
			});
			const url = URL.createObjectURL(
				new Blob([result.data ?? "{}"], { type: "application/json" }),
			);
			const link = document.createElement("a");
			link.href = url;
			link.download = "askly-data.json";
			link.click();
			URL.revokeObjectURL(url);
			setStatus("Your data export is ready.");
		} catch {
			setStatus("We couldn't prepare your export. Please try again.");
		} finally {
			setBusy(false);
		}
	};

	const handleErasure = async () => {
		setBusy(true);
		setStatus(null);
		try {
			await requestErasure({ contactSessionId });
			setContactSessionId(null);
			setStatus("Your data has been removed.");
			setScreen("auth");
		} catch {
			setStatus("We couldn't remove your data. Please try again.");
		} finally {
			setBusy(false);
		}
	};

	return (
		<div className="flex flex-col gap-2 border-t border-hairline px-6 py-4">
			<p className="text-xs font-medium text-ink-subtle">Your privacy</p>
			<div className="flex gap-2">
				<Button
					type="button"
					variant="ghost"
					size="sm"
					disabled={busy}
					onClick={handleExport}
					className="h-10 rounded-xl bg-surface-2 px-3 text-xs text-ink-muted hover:bg-surface-3 hover:text-foreground"
				>
					Export my data
				</Button>
				<Button
					type="button"
					variant="ghost"
					size="sm"
					disabled={busy}
					onClick={handleErasure}
					className="h-10 rounded-xl bg-surface-2 px-3 text-xs text-ink-muted hover:bg-surface-3 hover:text-foreground"
				>
					Delete my data
				</Button>
			</div>
			{status && (
				<output aria-live="polite" className="text-xs text-ink-subtle">
					{status}
				</output>
			)}
		</div>
	);
};
