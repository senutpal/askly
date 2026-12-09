"use client";

import type { Doc } from "@workspace/backend/types";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
	Button,
	cn,
	DiceBearAvatar,
} from "@workspace/ui";
import { ClockIcon, GlobeIcon, MailIcon, MonitorIcon } from "lucide-react";
import Link from "next/link";
import type React from "react";
import { useMemo } from "react";

type InfoItem = {
	label: string;
	value: string | React.ReactNode;
	className?: string;
};

function formatTimezoneOffset(offsetMinutes: number): string {
	const sign = offsetMinutes <= 0 ? "+" : "-";
	const absMinutes = Math.abs(offsetMinutes);
	const hours = Math.floor(absMinutes / 60);
	const minutes = absMinutes % 60;
	return `UTC${sign}${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;
}

function formatDate(timestamp?: number) {
	if (!timestamp) return "Unknown";
	return new Date(timestamp).toLocaleString();
}

type InfoSection = {
	id: string;
	icon: React.ComponentType<{ className?: string }>;
	title: string;
	items: InfoItem[];
};

function parseUserAgent(userAgent?: string) {
	if (!userAgent) {
		return {
			browser: "Unknown",
			browserVersion: "",
			os: "Unknown",
			osVersion: "",
			device: "Unknown",
			deviceModel: "",
		};
	}

	let browser = "Unknown";
	let browserVersion = "";
	let os = "Unknown";
	let osVersion = "";
	let device = "desktop";

	if (/mobile/i.test(userAgent)) {
		device = "mobile";
	} else if (/tablet|ipad/i.test(userAgent)) {
		device = "tablet";
	}
	if (/windows nt 10/i.test(userAgent)) {
		os = "Windows";
		osVersion = "10/11";
	} else if (/windows nt/i.test(userAgent)) {
		os = "Windows";
	} else if (/mac os x ([\d_]+)/i.test(userAgent)) {
		os = "macOS";
		const match = userAgent.match(/mac os x ([\d_]+)/i);
		if (match?.[1]) {
			osVersion = match[1].replace(/_/g, ".");
		}
	} else if (/android ([\d.]+)/i.test(userAgent)) {
		os = "Android";
		const match = userAgent.match(/android ([\d.]+)/i);
		if (match?.[1]) {
			osVersion = match[1];
		}
	} else if (/iphone os ([\d_]+)/i.test(userAgent)) {
		os = "iOS";
		const match = userAgent.match(/iphone os ([\d_]+)/i);
		if (match?.[1]) {
			osVersion = match[1].replace(/_/g, ".");
		}
	} else if (/linux/i.test(userAgent)) {
		os = "Linux";
	}
	if (/edg\/([\d.]+)/i.test(userAgent)) {
		browser = "Microsoft Edge";
		browserVersion = userAgent.match(/edg\/([\d.]+)/i)?.[1] ?? "";
	} else if (
		/chrome\/([\d.]+)/i.test(userAgent) &&
		!/chromium/i.test(userAgent)
	) {
		browser = "Chrome";
		browserVersion = userAgent.match(/chrome\/([\d.]+)/i)?.[1] ?? "";
	} else if (
		/safari\/([\d.]+)/i.test(userAgent) &&
		!/chrome/i.test(userAgent)
	) {
		browser = "Safari";
		browserVersion = userAgent.match(/version\/([\d.]+)/i)?.[1] ?? "";
	} else if (/firefox\/([\d.]+)/i.test(userAgent)) {
		browser = "Firefox";
		browserVersion = userAgent.match(/firefox\/([\d.]+)/i)?.[1] ?? "";
	}

	return {
		browser,
		browserVersion,
		os,
		osVersion,
		device,
		deviceModel: "",
	};
}

const MetaRow = ({ label, value, className }: InfoItem) => (
	<div className="flex items-start justify-between gap-4 text-sm">
		<span className="shrink-0 text-ink-subtle">{label}</span>
		<span className={cn("min-w-0 text-right text-foreground", className)}>
			{value}
		</span>
	</div>
);

export const ContactPanel = ({
	contactSession,
}: {
	contactSession: Doc<"contactSessions"> | null | undefined;
}) => {
	const userAgentInfo = useMemo(
		() => parseUserAgent(contactSession?.metadata?.userAgent),
		[contactSession?.metadata?.userAgent],
	);

	const accordionSections = useMemo<InfoSection[]>(() => {
		if (!contactSession?.metadata) {
			return [];
		}

		return [
			{
				id: "device-info",
				icon: MonitorIcon,
				title: "Device information",
				items: [
					{
						label: "Browser",
						value: `${userAgentInfo.browser}${
							userAgentInfo.browserVersion
								? ` ${userAgentInfo.browserVersion}`
								: ""
						}`,
					},
					{
						label: "OS",
						value: `${userAgentInfo.os}${
							userAgentInfo.osVersion ? ` ${userAgentInfo.osVersion}` : ""
						}`,
					},
					{
						label: "Device",
						value: `${userAgentInfo.device}${
							userAgentInfo.deviceModel
								? ` ${userAgentInfo.deviceModel.toUpperCase()}`
								: ""
						}`,
						className: "capitalize",
					},
					{
						label: "Screen",
						value: contactSession.metadata.screenResolution,
					},
					{
						label: "Viewport",
						value: contactSession.metadata.viewportSize,
					},
					{
						label: "Cookies",
						value: contactSession.metadata.cookieEnabled
							? "Enabled"
							: "Disabled",
					},
				],
			},
			{
				id: "location-info",
				icon: GlobeIcon,
				title: "Location & language",
				items: [
					{
						label: "Location",
						value: contactSession.metadata.timezone,
					},
					{
						label: "Language",
						value: contactSession.metadata.language,
					},
					{
						label: "Current page",
						value: contactSession.metadata.currentUrl ?? "Unknown",
						className: "max-w-[60%] truncate",
					},
					{
						label: "Timezone",
						value:
							contactSession.metadata.timezoneOffset !== undefined
								? formatTimezoneOffset(contactSession.metadata.timezoneOffset)
								: "Unknown",
						className: "tabular-nums",
					},
				],
			},
			{
				id: "session-info",
				icon: ClockIcon,
				title: "Session details",
				items: [
					{
						label: "Session ID",
						value: String(contactSession._id),
						className: "max-w-[60%] truncate font-mono text-xs",
					},
					{
						label: "Created at",
						value: formatDate(contactSession._creationTime),
						className: "tabular-nums",
					},
				],
			},
		];
	}, [contactSession, userAgentInfo]);

	if (!contactSession) {
		return null;
	}

	return (
		<div className="flex h-full w-full flex-col border-l border-hairline bg-surface-1 text-foreground lg:border-l-0">
			<div className="flex flex-col gap-3 border-b border-hairline p-4">
				<div className="flex items-center gap-3">
					<DiceBearAvatar seed={contactSession._id} size={42} />
					<div className="min-w-0 flex-1">
						<p className="truncate text-sm font-medium text-foreground">
							{contactSession.name}
						</p>
						<p className="truncate text-xs text-ink-subtle">
							{contactSession.email}
						</p>
					</div>
				</div>
				<Button asChild className="w-full" size="lg">
					<Link href={`mailto:${contactSession.email}`}>
						<MailIcon />
						<span>Send email</span>
					</Link>
				</Button>
			</div>

			{contactSession.metadata && accordionSections.length > 0 && (
				<Accordion className="w-full rounded-none" collapsible type="single">
					{accordionSections.map((section) => (
						<AccordionItem
							className="border-hairline"
							key={section.id}
							value={section.id}
						>
							<AccordionTrigger className="items-center rounded-none px-4 py-3 transition-colors hover:bg-surface-2 hover:no-underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-1">
								<span className="flex items-center gap-2.5">
									<section.icon className="size-4 shrink-0 text-ink-subtle" />
									<span className="text-sm font-medium text-foreground">
										{section.title}
									</span>
								</span>
							</AccordionTrigger>
							<AccordionContent className="px-4 pb-4">
								<div className="flex flex-col gap-2.5">
									{section.items.map((item) => (
										<MetaRow key={`${section.id}-${item.label}`} {...item} />
									))}
								</div>
							</AccordionContent>
						</AccordionItem>
					))}
				</Accordion>
			)}
		</div>
	);
};
