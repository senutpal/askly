import type { ReactNode } from "react";

export const LegalSection = ({
	title,
	children,
}: {
	title: string;
	children: ReactNode;
}) => (
	<section className="border-b border-hairline py-8 first:pt-0 last:border-b-0 last:pb-0">
		<h2 className="text-xl font-semibold tracking-tight text-foreground">
			{title}
		</h2>
		<div className="mt-4 space-y-4 text-[15px] leading-7 text-ink-muted [&_a]:font-medium [&_a]:text-link-accent [&_a]:underline [&_a]:decoration-link-accent/40 [&_a]:underline-offset-4 [&_a:hover]:decoration-link-accent [&_code]:rounded-md [&_code]:border [&_code]:border-hairline [&_code]:bg-surface-2 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.8125rem] [&_code]:text-foreground [&_h3]:mt-7 [&_h3]:mb-1 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:tracking-tight [&_h3]:text-foreground [&_h3:first-child]:mt-0 [&_li]:ml-5 [&_li]:pl-1 [&_li]:marker:text-ink-subtle [&_ol]:space-y-2 [&_ol_li]:list-decimal [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:space-y-2 [&_ul_li]:list-disc">
			{children}
		</div>
	</section>
);
