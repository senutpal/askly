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
	const launcherAlign = position === "bottom-left" ? "left-0" : "right-0";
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
		<div className="relative mx-auto h-[600px] w-[350px]">
			<div className="relative flex h-full flex-col">
				{isOpen && (
					<div
						className={`absolute bottom-8 ${panelAlign} z-10 flex w-[300px] flex-col overflow-hidden rounded-2xl border bg-background shadow-xl`}
						style={{ ...previewStyle, ...panelStyle }}
					>
						<div
							className="flex items-center justify-between bg-gradient-to-b from-blue-400 to-blue-600 p-4"
							style={
								primary
									? { backgroundImage: "none", backgroundColor: primary }
									: undefined
							}
						>
							<div className="flex items-center gap-2">
								<div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
									{logo ? (
										<Image
											src={logo}
											alt="logo"
											width={24}
											height={24}
											unoptimized
											className="h-6 w-6 rounded-md object-contain"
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
								<div>
									<p className="font-semibold text-sm text-white">
										{brandingName}
									</p>
								</div>
							</div>
							<button
								type="button"
								onClick={() => setIsOpen(false)}
								className="text-white/80 hover:text-white"
							>
								<X className="h-5 w-5" />
							</button>
						</div>

						<div className="flex h-[300px] flex-col gap-4 overflow-y-auto p-4">
							{messages.map((msg) => (
								<div
									key={`${msg.role}-${msg.content}`}
									className={`max-w-[80%] rounded-2xl p-3 text-sm ${
										msg.role === "agent"
											? "bg-[var(--widget-surface,var(--color-muted))] text-foreground rounded-tl-none"
											: "bg-primary text-primary-foreground ml-auto rounded-tr-none"
									}`}
								>
									{msg.content}
								</div>
							))}
						</div>

						<div className="flex flex-col gap-2 overflow-x-auto p-2 px-4 pb-0 scrollbar-hide">
							{Object.values(data.defaultSuggestions || {}).map(
								(suggestion) =>
									suggestion && (
										<button
											type="button"
											key={suggestion}
											className="whitespace-nowrap rounded-full border bg-background px-3 py-1 text-xs text-muted-foreground hover:bg-muted"
										>
											{suggestion}
										</button>
									),
							)}
						</div>

						{showPoweredBy && (
							<div className="border-t px-3 py-1.5 text-center text-[10px] font-medium text-muted-foreground">
								Powered by {brandingName}
							</div>
						)}

						<div className="p-4">
							<div className="flex items-center gap-2 rounded-full border bg-background p-1 pl-4">
								<input
									className="flex-1 bg-transparent text-sm outline-none"
									placeholder="Type a message..."
									disabled
								/>
								<Button size="icon" className="h-8 w-8 rounded-full">
									<Send className="h-4 w-4" />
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
					className={`absolute bottom-0 ${launcherAlign} flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg hover:scale-105 transition-transform`}
				>
					<MessageCircle className="h-7 w-7" />
				</button>
			)}
		</div>
	);
};
