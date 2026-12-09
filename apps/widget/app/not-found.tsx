import { Button } from "@workspace/ui";
import Link from "next/link";

export default function NotFound() {
	return (
		<main className="flex h-full w-full items-center justify-center bg-canvas px-4 text-foreground">
			<div className="w-full max-w-sm rounded-xl border border-hairline bg-surface-1 p-6 text-center">
				<p className="font-mono text-xs font-medium text-ink-subtle tabular-nums">
					404
				</p>
				<h1 className="mt-2 text-xl font-semibold tracking-tight">
					Page not found
				</h1>
				<p className="mt-2 text-sm text-ink-muted">
					This widget route could not be found.
				</p>
				<div className="mt-5">
					<Button asChild size="sm">
						<Link href="/">Go home</Link>
					</Button>
				</div>
			</div>
		</main>
	);
}
