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
	<section>
		<p className="mt-4 leading-7 text-muted-foreground">
			These functions are exported under <code>api.public</code> and are used by
			the widget. Calls use the normal Convex client: queries with{" "}
			<code>convex.query</code>, mutations with <code>convex.mutation</code>,
			and actions with <code>convex.action</code>.
		</p>

		<aside className="my-6 rounded-xl border-l-4 border-sky-200 bg-sky-50/70 px-5 py-4 text-sm leading-6 text-sky-950 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-100">
			<p className="mb-2 font-semibold">Contact-session authentication</p>
			<p>
				Public widget functions do not require a Clerk JWT. The widget issues a
				short-lived challenge, creates a contact session, and passes{" "}
				<code>contactSessionId</code> to session-scoped functions. Organization
				lookups only need <code>organizationId</code>. Dashboard and private
				functions remain Clerk-protected.
			</p>
		</aside>

		<CodeBlock code={sessionExample} filename="widget-session.ts" />

		<div className="mt-10 space-y-10">
			{endpointGroups.map(({ module, endpoints }) => (
				<div key={module} className="space-y-4">
					<div>
						<h3 className="text-lg font-semibold text-foreground">
							{apiModuleCopy[module].title}
						</h3>
						<p className="text-sm text-muted-foreground">
							{apiModuleCopy[module].description}
						</p>
					</div>
					{endpoints.map((endpoint) => (
						<div
							key={endpoint.path}
							className="overflow-hidden rounded-xl border border-border"
						>
							<div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-3">
								<code className="font-mono text-sm font-semibold text-foreground">
									api.public.{endpoint.path}
								</code>
								<span className="rounded-full border border-border bg-background px-2 py-0.5 text-xs uppercase tracking-wide text-muted-foreground">
									{endpoint.kind}
								</span>
							</div>
							<p className="px-4 pt-3 text-sm text-muted-foreground">
								{apiEndpointCopy[endpoint.path] ??
									`Public ${endpoint.kind} exported by the backend.`}
							</p>
							{endpoint.args.length > 0 ? (
								<div className="overflow-x-auto p-4">
									<table className="w-full border-collapse text-left text-sm">
										<thead>
											<tr>
												<th className="border-b border-border px-3 py-2 font-semibold text-foreground">
													Argument
												</th>
												<th className="border-b border-border px-3 py-2 font-semibold text-foreground">
													Type
												</th>
												<th className="border-b border-border px-3 py-2 font-semibold text-foreground">
													Required
												</th>
											</tr>
										</thead>
										<tbody>
											{endpoint.args.map((arg) => (
												<tr key={arg.name}>
													<td className="border-b border-border/60 px-3 py-2 font-mono text-xs text-foreground">
														{arg.name}
													</td>
													<td className="border-b border-border/60 px-3 py-2 font-mono text-xs text-muted-foreground">
														{arg.type}
													</td>
													<td className="border-b border-border/60 px-3 py-2 text-muted-foreground">
														{arg.optional ? "No" : "Yes"}
													</td>
												</tr>
											))}
										</tbody>
									</table>
								</div>
							) : (
								<p className="px-4 pb-4 text-xs text-muted-foreground">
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
