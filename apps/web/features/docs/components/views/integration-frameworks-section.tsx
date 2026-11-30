import { Code2 } from "lucide-react";
import { codeExamples } from "../../config/content";
import { EnhancedCodeBlock } from "../shared/enhanced-code-block";
import { SectionHeading } from "../shared/section-heading";

export const IntegrationFrameworksSection = () => (
	<section>
		<SectionHeading icon={Code2}>Framework Specifics</SectionHeading>

		<div className="space-y-12">
			<div>
				<div className="flex items-center gap-2 mb-3">
					<div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
					<h3 className="text-lg font-medium text-zinc-900 dark:text-white">
						React
					</h3>
				</div>
				<p className="text-zinc-600 dark:text-zinc-400 mb-4">
					Use the{" "}
					<code className="px-1.5 py-0.5 bg-zinc-100 dark:bg-zinc-800 rounded text-sm font-mono">
						useEffect
					</code>{" "}
					hook to load the widget when the component mounts.
				</p>
				<EnhancedCodeBlock
					code={codeExamples.embedReact}
					language="javascript"
					filename="App.jsx"
				/>
			</div>

			<div>
				<div className="flex items-center gap-2 mb-3">
					<div className="w-1.5 h-1.5 rounded-full bg-zinc-900 dark:bg-zinc-100" />
					<h3 className="text-lg font-medium text-zinc-900 dark:text-white">
						Next.js
					</h3>
				</div>
				<p className="text-zinc-600 dark:text-zinc-400 mb-4">
					Use the optimized{" "}
					<code className="px-1.5 py-0.5 bg-zinc-100 dark:bg-zinc-800 rounded text-sm font-mono">
						Script
					</code>{" "}
					component.
				</p>
				<EnhancedCodeBlock
					code={codeExamples.embedNextjs}
					language="javascript"
					filename="layout.js"
				/>
				<div className="mt-4 text-sm text-zinc-500">
					<span className="font-medium text-zinc-900 dark:text-zinc-200">
						Pro Tip:
					</span>{" "}
					Use <code className="font-mono text-xs">strategy="lazyOnload"</code>{" "}
					to improve your Core Web Vitals by deferring the widget load.
				</div>
			</div>

			<div>
				<div className="flex items-center gap-2 mb-3">
					<div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
					<h3 className="text-lg font-medium text-zinc-900 dark:text-white">
						Vue.js
					</h3>
				</div>
				<EnhancedCodeBlock
					code={`<template>
  <div id="app">
    <!-- Your app content -->
  </div>
</template>

<script>
export default {
  mounted() {
    const script = document.createElement('script');
    script.src = 'https://your-domain.com/widget.js';
    script.setAttribute('data-organization-id', 'org_xxxxxxxx');
    document.body.appendChild(script);
  },
  beforeUnmount() {
    window.AsklyWidget?.destroy();
  }
}
</script>`}
					language="html"
					filename="App.vue"
				/>
			</div>
		</div>
	</section>
);
