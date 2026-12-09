import Link from "next/link";

export const AuthLayout = ({ children }: { children: React.ReactNode }) => {
	return (
		<div className="flex min-h-screen min-w-full flex-col items-center justify-center gap-6 px-6 py-10">
			{children}
			<p className="max-w-md text-center text-xs leading-relaxed text-muted-foreground">
				By continuing, you agree to the{" "}
				<Link
					className="font-medium text-foreground underline underline-offset-4"
					href="/terms"
				>
					Terms of Use
				</Link>{" "}
				and acknowledge the{" "}
				<Link
					className="font-medium text-foreground underline underline-offset-4"
					href="/privacy"
				>
					Privacy Notice
				</Link>
				, including how visitor sessions and browser details are stored and how
				to delete them.
			</p>
		</div>
	);
};
