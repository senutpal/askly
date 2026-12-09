import Image from "next/image";

export const ConversationsView = () => {
	return (
		<div className="flex h-full flex-1 flex-col items-center justify-center gap-3 bg-canvas px-6 text-center">
			<span className="flex size-12 items-center justify-center rounded-xl border border-hairline bg-surface-1">
				<Image alt="Logo" height={32} width={32} src="/logo.svg" />
			</span>
			<div className="space-y-1">
				<p className="text-sm font-medium text-foreground">Askly</p>
				<p className="text-xs text-ink-subtle">
					Select a conversation to open the thread.
				</p>
			</div>
		</div>
	);
};
