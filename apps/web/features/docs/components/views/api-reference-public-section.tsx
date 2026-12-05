import { KeyRound, Server } from "lucide-react";
import generatedEndpoints from "../../config/api-reference.generated.json";
import {
	apiEndpointCopy,
	apiModuleCopy,
	apiModuleOrder,
} from "../../config/api-reference-copy";
import { InfoCard, NoticeCard } from "../cards";

const endpointGroups = apiModuleOrder.map((module) => ({
	endpoints: generatedEndpoints.filter((endpoint) =>
		endpoint.path.startsWith(`${module}.`),
	),
	module,
}));

export const ApiReferencePublicSection = () => (
	<section>
		<InfoCard variant="heading" icon={Server}>
			Convex Public API
		</InfoCard>
		<p className="mb-8 text-zinc-600 dark:text-zinc-400 leading-relaxed">
			These functions are exported under{" "}
			<code className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-sm font-mono text-zinc-900 dark:text-zinc-200">
				api.public
			</code>{" "}
			and are used by the widget. Calls use the normal Convex client: queries
			with <code className="text-sm font-mono">convex.query</code>, mutations
			with <code className="text-sm font-mono">convex.mutation</code>, and
			actions with <code className="text-sm font-mono">convex.action</code>.
		</p>

		<NoticeCard
			variant="box"
			icon={KeyRound}
			title="Contact-session authentication"
		>
			Public widget functions do not require a Clerk JWT. The widget issues a
			short-lived challenge, creates a contact session, and passes{" "}
			<code>contactSessionId</code> to session-scoped functions. Organization
			lookups only need <code>organizationId</code>. Dashboard and private
			functions remain Clerk-protected.
		</NoticeCard>

		<InfoCard
			variant="code"
			filename="widget-session.ts"
			code={`const { token } = await convex.mutation(api.public.challenges.issue, {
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
});`}
		/>

		<div className="mt-10 space-y-10">
			{endpointGroups.map(({ module, endpoints }) => (
				<div key={module} className="space-y-4">
					<div>
						<h3 className="text-lg font-medium text-zinc-900 dark:text-white">
							{apiModuleCopy[module].title}
						</h3>
						<p className="text-sm text-zinc-500 dark:text-zinc-400">
							{apiModuleCopy[module].description}
						</p>
					</div>
					{endpoints.map((endpoint) => (
						<InfoCard
							key={endpoint.path}
							variant="api"
							title={`api.public.${endpoint.path}`}
							label={endpoint.kind}
						>
							<p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
								{apiEndpointCopy[endpoint.path] ??
									`Public ${endpoint.kind} exported by the backend.`}
							</p>
							<InfoCard
								variant="table"
								params={endpoint.args.map((arg) => ({
									name: arg.name,
									type: arg.type,
									desc: arg.optional ? "Optional." : "Required.",
									required: !arg.optional,
								}))}
							/>
						</InfoCard>
					))}
				</div>
			))}
		</div>
	</section>
);
