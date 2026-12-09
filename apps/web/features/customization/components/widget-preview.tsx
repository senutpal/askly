"use client";

import { Button } from "@workspace/ui";
import { MessageCircle, Send, X } from "lucide-react";
import Image from "next/image";
import type React from "react";
import { useEffect, useState } from "react";
import type { FormSchema } from "../schema";

interface WidgetPreviewProps {
	data: Partial<FormSchema>;
}

export const WidgetPreview = ({ data }: WidgetPreviewProps) => {
	const [isOpen, setIsOpen] = useState(true);
	const theming = data.theming;
	const primary = theming?.colors?.primary || undefined;
	const background = theming?.colors?.background || undefined;
	const textColor = theming?.colors?.text || undefined;
	const surface = theming?.colors?.surface || undefined;
	const font = theming?.font?.trim() ? theming.font : undefined;
	const logo = theming?.logo?.trim() ? theming.logo : undefined;
	const brandingName = theming?.branding?.name?.trim()
		? theming.branding.name
		: "Askly";
	const showPoweredBy = theming?.branding?.showPoweredBy ?? true;
	const position = theming?.position ?? "bottom-right";
	const panelAlign = position === "bottom-left" ? "left-4" : "right-4";
	const launcherAlign = position === "bottom-left" ? "left-4" : "right-4";
	const panelStyle = {
		backgroundColor: background,
		color: textColor,
		fontFamily: font,
	};
	const previewStyle = {
		"--widget-primary": primary,
		"--widget-surface": surface,
	} as React.CSSProperties;
	const [messages, setMessages] = useState<
		{ role: "agent" | "user"; content: string }[]
	>([]);

	useEffect(() => {
		if (data.greetMessage && data.greetMessage.trim().length > 0) {
			setMessages([{ role: "agent", content: data.greetMessage }]);
		} else {
			setMessages([]);
		}
	}, [data.greetMessage]);

	return (
		<div className="mx-auto w-full max-w-[350px]">
			<div className="relative h-[600px] overflow-hidden rounded-lg border border-hairline bg-surface-2">
				<div className="relative flex h-full flex-col">
					{isOpen && (
						<div
							className={`absolute bottom-8 ${panelAlign} z-10 flex w-[300px] flex-col overflow-hidden rounded-lg border border-hairline bg-surface-1 shadow-md`}
							style={{ ...previewStyle, ...panelStyle }}
						>
							<div
								className="flex items-center justify-between bg-primary p-4 text-primary-foreground"
								style={primary ? { backgroundColor: primary } : undefined}
							>
								<div className="flex items-center gap-2">
									<div className="flex size-8 items-center justify-center rounded-full bg-primary-foreground/20">
										{logo ? (
											<Image
												src={logo}
												alt="logo"
												width={24}
												height={24}
												unoptimized
												className="size-6 rounded-md object-contain"
											/>
										) : (
											<Image
												src="/logo.svg"
												alt="logo"
												width={24}
												height={24}
												className="invert"
											/>
										)}
									</div>
									<p className="text-sm font-semibold">{brandingName}</p>
								</div>
								<button
									type="button"
									onClick={() => setIsOpen(false)}
									className="-m-1 rounded-md p-1 text-primary-foreground/80 transition-colors hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/40"
								>
									<X className="size-5" />
								</button>
							</div>

							<div className="flex h-[300px] flex-col gap-3 overflow-y-auto p-4">
								{messages.map((msg) => (
									<div
										key={`${msg.role}-${msg.content}`}
										className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${
											msg.role === "agent"
												? "rounded-tl-none bg-[var(--widget-surface,var(--color-surface-2))] text-foreground"
												: "ml-auto rounded-tr-none bg-[var(--widget-primary,var(--color-primary))] text-primary-foreground"
										}`}
									>
										{msg.content}
									</div>
								))}
							</div>

							<div className="scrollbar-hide flex flex-col gap-2 overflow-x-auto p-2 px-4 pb-0">
								{Object.values(data.defaultSuggestions || {}).map(
									(suggestion) =>
										suggestion && (
											<button
												type="button"
												key={suggestion}
												className="whitespace-nowrap rounded-full border border-hairline bg-surface-1 px-3 py-1 text-xs text-ink-muted transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
											>
												{suggestion}
											</button>
										),
								)}
							</div>

							{showPoweredBy && (
								<div className="border-t border-hairline px-3 py-1.5 text-center text-[10px] font-medium text-ink-tertiary">
									Powered by {brandingName}
								</div>
							)}

							<div className="p-4">
								<div className="flex items-center gap-2 rounded-full border border-hairline bg-surface-1 p-1 pl-4 focus-within:border-hairline-strong">
									<input
										className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-subtle"
										placeholder="Type a message..."
										disabled
									/>
									<Button
										size="icon"
										className="size-8 rounded-full bg-[var(--widget-primary,var(--color-primary))]"
									>
										<Send className="size-4" />
									</Button>
								</div>
							</div>
						</div>
					)}
				</div>
				{!isOpen && (
					<button
						type="button"
						onClick={() => setIsOpen(true)}
						className={`absolute bottom-4 ${launcherAlign} flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface-2`}
					>
						<MessageCircle className="size-7" />
					</button>
				)}
			</div>
		</div>
	);
};
