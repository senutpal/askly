"use client";

import {
	Button,
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
} from "@workspace/ui";
import { Bot, Phone, Settings, UnplugIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { VapiAssistantsTab } from "./vapi-assistants-tab";
import { VapiPhoneNumbersTab } from "./vapi-phone-numbers-tab";

interface VapiConnectedViewProps {
	onDisconnect: () => void;
}

export const VapiConnectedView = ({ onDisconnect }: VapiConnectedViewProps) => {
	const [activeTab, setActiveTab] = useState("phone-numbers");

	return (
		<div className="space-y-4">
			<Card>
				<CardHeader>
					<div className="flex flex-wrap items-center justify-between gap-4">
						<div className="flex items-center gap-4">
							<Image
								alt="vapi"
								className="rounded-lg object-contain"
								height={48}
								width={48}
								src="/vapi.jpg"
							/>
							<div className="space-y-1">
								<CardTitle>Vapi Integration</CardTitle>
								<CardDescription>
									Manage your phone numbers and AI assistants
								</CardDescription>
							</div>
						</div>
						<div className="flex items-center gap-2">
							<span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface-2 px-2.5 py-1 text-xs font-medium text-success">
								<span
									aria-hidden="true"
									className="size-1.5 rounded-full bg-success"
								/>
								Connected
							</span>
							<Button onClick={onDisconnect} size="sm" variant="destructive">
								<UnplugIcon /> Disconnect
							</Button>
						</div>
					</div>
				</CardHeader>
			</Card>

			<Card>
				<CardHeader>
					<div className="flex flex-wrap items-center justify-between gap-4">
						<div className="flex items-center gap-4">
							<div className="flex size-12 items-center justify-center rounded-lg border border-hairline bg-surface-2">
								<Settings
									className="size-6 text-ink-subtle"
									aria-hidden="true"
								/>
							</div>
							<div className="space-y-1">
								<CardTitle>Widget Configuration</CardTitle>
								<CardDescription>
									Set up voice calls for your chat widget
								</CardDescription>
							</div>
						</div>
						<Button asChild>
							<Link href="/customization#bottom">
								<Settings />
								Configure
							</Link>
						</Button>
					</div>
				</CardHeader>
			</Card>

			<div className="overflow-hidden rounded-lg border border-hairline bg-surface-1">
				<Tabs
					className="gap-0"
					defaultValue="phone-numbers"
					onValueChange={setActiveTab}
					value={activeTab}
				>
					<TabsList className="grid h-10 w-full grid-cols-2">
						<TabsTrigger className="h-full" value="phone-numbers">
							<Phone />
							Phone Numbers
						</TabsTrigger>
						<TabsTrigger className="h-full" value="assistants">
							<Bot />
							AI Assistants
						</TabsTrigger>
					</TabsList>
					<TabsContent value="phone-numbers">
						<VapiPhoneNumbersTab />
					</TabsContent>
					<TabsContent value="assistants">
						<VapiAssistantsTab />
					</TabsContent>
				</Tabs>
			</div>
		</div>
	);
};
