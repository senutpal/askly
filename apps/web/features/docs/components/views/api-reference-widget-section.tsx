import { Palette, Terminal } from "lucide-react";
import { InfoCard, NoticeCard } from "../cards";

export const ApiReferenceWidgetSection = () => (
	<section>
		<InfoCard variant="heading" icon={Terminal}>
			Widget JavaScript API
		</InfoCard>
		<p className="mb-8 text-zinc-600 dark:text-zinc-400 leading-relaxed">
			The embed script reads{" "}
			<code className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-sm font-mono text-zinc-900 dark:text-zinc-200">
				data-organization-id
			</code>{" "}
			and optional{" "}
			<code className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-sm font-mono text-zinc-900 dark:text-zinc-200">
				data-position
			</code>{" "}
			attributes, renders the launcher, and exposes{" "}
			<code className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-sm font-mono text-zinc-900 dark:text-zinc-200">
				window.AsklyWidget
			</code>{" "}
			for programmatic control.
		</p>

		<InfoCard
			variant="api"
			title="init(config)"
			label="Method"
			description="Re-initializes the widget with a different organization or position. Pass a configuration object; omitted options keep their current values. The embed script must already be loaded with a data-organization-id attribute."
		>
			<InfoCard
				variant="code"
				code={`window.AsklyWidget.init({
  organizationId: 'org_xxxxxxxx',
  position: 'bottom-right'
});`}
			/>
			<InfoCard
				variant="table"
				params={[
					{
						name: "organizationId",
						type: "string",
						desc: "Organization to connect. If omitted, keeps the current value.",
					},
					{
						name: "position",
						type: "'bottom-right' | 'bottom-left'",
						desc: "Launcher placement. If omitted, keeps the current value.",
					},
				]}
			/>
			<NoticeCard
				variant="alert"
				tone="info"
				title="Theming is not an init option"
			>
				<Palette className="inline w-4 h-4 mr-1 align-text-bottom" />
				Colors, logo, font, branding, default position, and proactive triggers
				are saved in widget settings and applied by the widget. There is no
				theme or style argument on the JavaScript API.
			</NoticeCard>
		</InfoCard>

		<div className="grid md:grid-cols-2 gap-6">
			<InfoCard variant="api" title="show()" label="Void">
				<p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
					Opens the widget interface and updates the launcher state.
				</p>
				<InfoCard variant="code" code="window.AsklyWidget.show();" />
			</InfoCard>

			<InfoCard variant="api" title="hide()" label="Void">
				<p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
					Closes the widget interface and restores the launcher icon.
				</p>
				<InfoCard variant="code" code="window.AsklyWidget.hide();" />
			</InfoCard>
		</div>

		<InfoCard variant="api" title="destroy()" label="Void">
			<p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
				Removes the widget from the DOM and cleans up its listeners. Call{" "}
				<code className="text-sm font-mono">{"init({})"}</code> to render it
				again; the page does not need to reload.
			</p>
			<InfoCard variant="code" code="window.AsklyWidget.destroy();" />
		</InfoCard>
	</section>
);
