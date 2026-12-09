import generatedEndpoints from "../config/api-reference.generated.json";
import {
	apiEndpointCopy,
	apiModuleCopy,
	apiModuleOrder,
} from "../config/api-reference-copy";
import { CodeBlock } from "./cards/code-block";

const endpointGroups = apiModuleOrder.map((module) => ({
	endpoints: generatedEndpoints.filter((endpoint) =>
		endpoint.path.startsWith(`${module}.`),
	),
	module,
}));

const inlineCode =
	"rounded-md border border-hairline bg-surface-2 px-1.5 py-0.5 font-mono text-[0.8125rem] text-foreground";

const sessionExample = `const { token } = await convex.mutation(api.public.challenges.issue, {
  organizationId
});

const contactSessionId = await convex.mutation(api.public.contactSessions.create, {
  name,
  email,
  organizationId,
  challengeToken: token
});

const conversationId = await convex.mutation(api.public.conversations.create, {
  contactSessionId
});

const conversation = await convex.query(api.public.conversations.getOne, {
  conversationId,
  contactSessionId
});

await convex.action(api.public.messages.create, {
  prompt,
  threadId: conversation.threadId,
  contactSessionId
});`;

export const ApiReferencePublicSection = () => (
	<section className="mt-4">
		<p className="leading-7 text-ink-muted">
			These functions are exported under{" "}
			<code className={inlineCode}>api.public</code> and are used by the widget.
			Calls use the normal Convex client: queries with{" "}
			<code className={inlineCode}>convex.query</code>, mutations with{" "}
			<code className={inlineCode}>convex.mutation</code>, and actions with{" "}
			<code className={inlineCode}>convex.action</code>.
		</p>

		<div
			role="note"
			className="my-6 rounded-xl border-l-4 border-l-link-accent bg-surface-2 px-5 py-4 text-sm leading-6 text-ink-muted"
		>
			<p className="mb-2 font-semibold text-foreground">
				Contact-session authentication
			</p>
			<p>
				Public widget functions do not require a Clerk JWT. The widget issues a
				short-lived challenge, creates a contact session, and passes{" "}
				<code className={inlineCode}>contactSessionId</code> to session-scoped
				functions. Organization lookups only need{" "}
				<code className={inlineCode}>organizationId</code>. Dashboard and
				private functions remain Clerk-protected.
			</p>
		</div>

		<CodeBlock code={sessionExample} filename="widget-session.ts" />

		<div className="mt-10 space-y-10">
			{endpointGroups.map(({ module, endpoints }) => (
				<div key={module} className="space-y-4">
					<div>
						<h2 className="text-lg font-semibold tracking-tight text-foreground">
							{apiModuleCopy[module].title}
						</h2>
						<p className="mt-1 text-sm text-ink-muted">
							{apiModuleCopy[module].description}
						</p>
					</div>
					{endpoints.map((endpoint) => (
						<div
							key={endpoint.path}
							className="overflow-hidden rounded-xl border border-hairline bg-surface-1"
						>
							<div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-surface-2 px-4 py-3">
								<code className="font-mono text-sm font-semibold text-foreground">
									api.public.{endpoint.path}
								</code>
								<span className="rounded-full border border-hairline bg-surface-1 px-2 py-0.5 text-xs uppercase tracking-wide text-ink-subtle">
									{endpoint.kind}
								</span>
							</div>
							<p className="px-4 pt-3 text-sm text-ink-muted">
								{apiEndpointCopy[endpoint.path] ??
									`Public ${endpoint.kind} exported by the backend.`}
							</p>
							{endpoint.args.length > 0 ? (
								<div
									className="overflow-x-auto p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
									// biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable table needs keyboard access
									tabIndex={0}
								>
									<table className="w-full border-collapse text-left text-sm">
										<thead>
											<tr>
												<th className="border-b border-hairline px-3 py-2 font-semibold text-foreground">
													Argument
												</th>
												<th className="border-b border-hairline px-3 py-2 font-semibold text-foreground">
													Type
												</th>
												<th className="border-b border-hairline px-3 py-2 font-semibold text-foreground">
													Required
												</th>
											</tr>
										</thead>
										<tbody>
											{endpoint.args.map((arg) => (
												<tr key={arg.name}>
													<td className="border-b border-hairline px-3 py-2 font-mono text-xs text-foreground">
														{arg.name}
													</td>
													<td className="border-b border-hairline px-3 py-2 font-mono text-xs text-ink-muted">
														{arg.type}
													</td>
													<td className="border-b border-hairline px-3 py-2 text-ink-muted">
														{arg.optional ? "No" : "Yes"}
													</td>
												</tr>
											))}
										</tbody>
									</table>
								</div>
							) : (
								<p className="px-4 pb-4 text-xs text-ink-subtle">
									No arguments.
								</p>
							)}
						</div>
					))}
				</div>
			))}
		</div>
	</section>
);
