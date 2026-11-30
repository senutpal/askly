import { Button } from "@workspace/ui";
import Link from "next/link";

export default function NotFound() {
	return (
		<div className="min-h-screen flex items-center justify-center px-4">
			<div className="text-center space-y-6">
				<h1 className="text-9xl font-bold text-primary">404</h1>
				<h2 className="text-3xl font-semibold">Page Not Found</h2>
				<p className="text-muted-foreground max-w-md mx-auto">
					Sorry, we couldn&apos;t find the page you&apos;re looking for. Please
					check the URL or return to the homepage.
				</p>
				<div className="flex gap-4 justify-center pt-4">
					<Button asChild size="lg">
						<Link href="/">Go Home</Link>
					</Button>
					<Button asChild variant="outline" size="lg">
						<Link href="/conversations">Dashboard</Link>
					</Button>
				</div>
			</div>
		</div>
	);
}
