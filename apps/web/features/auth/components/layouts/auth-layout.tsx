import Link from "next/link";

const CONSENT_LINK =
	"rounded-sm font-medium text-link-accent underline underline-offset-4 outline-none transition-colors duration-150 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50";

export const AuthLayout = ({ children }: { children: React.ReactNode }) => {
	return (
		<div className="flex min-h-svh min-w-full flex-col bg-canvas text-foreground">
			<main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-10">
				{children}
			</main>
			<footer className="px-6 pb-8">
				<p className="mx-auto max-w-md text-center text-xs leading-relaxed text-ink-subtle">
					By continuing, you agree to the{" "}
					<Link className={CONSENT_LINK} href="/terms">
						Terms of Use
					</Link>{" "}
					and acknowledge the{" "}
					<Link className={CONSENT_LINK} href="/privacy">
						Privacy Notice
					</Link>
					, including how visitor sessions and browser details are stored and
					how to delete them.
				</p>
			</footer>
		</div>
	);
};
