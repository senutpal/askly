import { Button } from "@workspace/ui";
import Link from "next/link";

export default function NotFound() {
	return (
		<main className="flex min-h-screen items-center justify-center bg-canvas px-4 text-foreground">
			<div className="w-full max-w-md rounded-xl border border-hairline bg-surface-1 p-8 text-center">
				<p className="font-mono text-xs font-medium text-ink-subtle tabular-nums">
					404
				</p>
				<h1 className="mt-2 text-2xl font-semibold tracking-tight">
					Page not found
				</h1>
				<p className="mt-2 text-sm text-ink-muted">
					This route does not exist. Check the address or return to Askly.
				</p>
				<div className="mt-6 flex flex-wrap justify-center gap-3">
					<Button asChild>
						<Link href="/">Go home</Link>
					</Button>
					<Button asChild variant="outline">
						<Link href="/conversations">Open dashboard</Link>
					</Button>
				</div>
			</div>
		</main>
	);
}
