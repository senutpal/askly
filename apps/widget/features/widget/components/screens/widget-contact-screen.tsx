import { Button } from "@workspace/ui";
import { useAtomValue, useSetAtom } from "jotai";
import { ArrowLeftIcon, CheckIcon, CopyIcon, PhoneIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { screenAtom, widgetSettingsAtom } from "../../atoms/widget-atoms";
import { WidgetHeader } from "../widget-header";

export const WidgetContactScreen = () => {
	const setScreen = useSetAtom(screenAtom);
	const widgetSettings = useAtomValue(widgetSettingsAtom);

	const phoneNumber = widgetSettings?.vapiSettings.phoneNumber;

	const [copied, setCopied] = useState(false);

	const handleCopy = async () => {
		if (!phoneNumber) {
			return;
		}
		try {
			await navigator.clipboard.writeText(phoneNumber);
			setCopied(true);
		} catch (error) {
			console.error(error);
		} finally {
			setTimeout(() => {
				setCopied(false);
			}, 2000);
		}
	};

	return (
		<div className="flex h-full flex-col bg-surface-1">
			<WidgetHeader className="px-4 py-4">
				<div className="flex items-center gap-x-3">
					<Button
						onClick={() => setScreen("selection")}
						variant="ghost"
						size="icon"
						type="button"
						aria-label="Back to options"
						className="size-10 rounded-full text-ink-muted transition-[background-color,color] duration-150 hover:bg-surface-2 hover:text-foreground"
					>
						<ArrowLeftIcon className="size-4" />
					</Button>
					<span className="text-base font-semibold text-foreground">
						Contact us
					</span>
				</div>
			</WidgetHeader>
			<div className="flex flex-1 flex-col items-center justify-center gap-y-6 p-6">
				<div className="relative flex size-24 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/20">
					<PhoneIcon className="size-10 text-primary" strokeWidth={1.5} />
				</div>
				<div className="space-y-1 text-center">
					<p className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1 text-sm font-medium text-ink-muted">
						<span
							aria-hidden="true"
							className="size-1.5 rounded-full bg-success"
						/>
						Available 24/7
					</p>
					<p className="pt-2 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
						{phoneNumber}
					</p>
					<p className="text-sm text-ink-subtle">
						Call us directly for immediate support
					</p>
				</div>
			</div>
			<div className="border-t border-hairline bg-surface-1 p-6 pb-8">
				<div className="flex flex-col items-center gap-y-3">
					<Button
						asChild
						className="h-12 w-full rounded-2xl text-sm font-medium shadow-sm transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.98]"
						size="lg"
					>
						<Link href={`tel:${phoneNumber}`}>
							<PhoneIcon className="mr-2 size-4" />
							Call now
						</Link>
					</Button>
					<Button
						className="h-12 w-full rounded-2xl border-hairline text-ink-muted transition-[background-color,border-color,color] duration-150 hover:bg-surface-2 hover:text-foreground"
						onClick={handleCopy}
						size="lg"
						variant="outline"
					>
						{copied ? (
							<>
								<CheckIcon className="mr-2 size-4 text-success" />
								<span className="font-medium text-success">Copied</span>
							</>
						) : (
							<>
								<CopyIcon className="mr-2 size-4" />
								Copy number
							</>
						)}
					</Button>
				</div>
			</div>
		</div>
	);
};
