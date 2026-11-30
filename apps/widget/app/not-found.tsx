import { Button } from "@workspace/ui";
import Link from "next/link";

export default function NotFound() {
	return (
		<div className="flex h-full w-full items-center justify-center px-4">
			<div className="max-w-sm space-y-4 text-center">
				<h1 className="text-6xl font-bold text-primary">404</h1>
				<h2 className="text-2xl font-semibold">Page Not Found</h2>
				<p className="text-sm text-muted-foreground">
					We couldn&apos;t find the page you&apos;re looking for.
				</p>
				<Button asChild>
					<Link href="/">Go Home</Link>
				</Button>
			</div>
		</div>
	);
}
