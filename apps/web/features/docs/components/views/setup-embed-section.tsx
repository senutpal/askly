import { Code2, Globe } from "lucide-react";
import { envExamples } from "../../config/content";
import { EnhancedCodeBlock } from "../shared/enhanced-code-block";
import { SectionHeading } from "../shared/section-heading";

export const SetupEmbedSection = () => (
	<section>
		<SectionHeading icon={Code2}>Embed Script</SectionHeading>
		<p className="mb-4 text-zinc-600 dark:text-zinc-400">
			Create{" "}
			<code className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-sm font-mono">
				apps/embed/.env
			</code>
			:
		</p>
		<EnhancedCodeBlock
			code={envExamples.embed}
			language="bash"
			filename="apps/embed/.env"
		/>

		<div className="mt-4 p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex gap-3">
			<Globe className="w-5 h-5 text-zinc-400 shrink-0" />
			<p className="text-sm text-zinc-600 dark:text-zinc-400">
				<strong>Widget URL:</strong> This points to your hosted widget
				application. In production, this would be{" "}
				<code className="text-xs bg-zinc-200 dark:bg-zinc-800 px-1 py-0.5 rounded">
					https://widget.yourdomain.com
				</code>
				.
			</p>
		</div>
	</section>
);
