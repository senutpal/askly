import { Button, cn } from "@workspace/ui";
import { useAtomValue, useSetAtom } from "jotai";
import { HomeIcon, InboxIcon, ShieldCheckIcon } from "lucide-react";
import { screenAtom, trustReturnScreenAtom } from "../atoms/widget-atoms";

const navButtonClass = (isActive: boolean) =>
	cn(
		"size-12 rounded-xl transition-[transform,opacity,background-color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
		isActive
			? "bg-primary text-primary-foreground shadow-sm"
			: "text-ink-subtle hover:bg-surface-2 hover:text-foreground",
	);

export const WidgetFooter = () => {
	const screen = useAtomValue(screenAtom);
	const setScreen = useSetAtom(screenAtom);
	const setTrustReturnScreen = useSetAtom(trustReturnScreenAtom);
	return (
		<footer className="flex items-center justify-around border-t border-hairline bg-surface-1/80 p-2 backdrop-blur-xl">
			<Button
				className={navButtonClass(screen === "selection")}
				onClick={() => setScreen("selection")}
				size="icon"
				variant="ghost"
				type="button"
				aria-label="Home"
				aria-current={screen === "selection" ? "page" : undefined}
			>
				<HomeIcon
					className="size-5"
					strokeWidth={screen === "selection" ? 2.5 : 2}
				/>
			</Button>

			<Button
				className={navButtonClass(screen === "inbox")}
				onClick={() => setScreen("inbox")}
				size="icon"
				variant="ghost"
				type="button"
				aria-label="Inbox"
				aria-current={screen === "inbox" ? "page" : undefined}
			>
				<InboxIcon
					className="size-5"
					strokeWidth={screen === "inbox" ? 2.5 : 2}
				/>
			</Button>

			<Button
				className={navButtonClass(screen === "trust")}
				onClick={() => {
					if (screen !== "trust") {
						setTrustReturnScreen(screen);
					}
					setScreen("trust");
				}}
				size="icon"
				variant="ghost"
				type="button"
				aria-label="How Askly answers"
				aria-current={screen === "trust" ? "page" : undefined}
			>
				<ShieldCheckIcon
					className="size-5"
					strokeWidth={screen === "trust" ? 2.5 : 2}
				/>
			</Button>
		</footer>
	);
};
