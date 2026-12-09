import Link from "next/link";
import { LegalSection } from "../legal-section";
import { LegalShell } from "../legal-shell";

const ISSUES_URL = "https://github.com/senutpal/askly/issues";
const SECURITY_URL =
	"https://github.com/senutpal/askly/security/advisories/new";

export const PrivacyView = () => (
	<LegalShell
		title="Privacy Notice"
		description="What the Askly web app and chat widget store, how long it is kept, and how to export or delete it."
		updated="December 9, 2026"
	>
		<LegalSection title="Scope">
			<p>
				Askly is an open-source AI support agent licensed under GPL-3.0. This
				notice describes what the Askly web app and chat widget store when you
				use them, how long the data is kept, and how you can get it back or
				delete it. It describes the software&apos;s default behavior.
			</p>
			<p>
				If you are chatting through a widget on an organization&apos;s website,
				that organization operates the deployment and may publish its own
				privacy policy. A self-hosted operator controls its own database,
				region, AI provider, and retention settings, so its policy may differ
				from this one.
			</p>
		</LegalSection>

		<LegalSection title="Information we collect">
			<h3>Starting a chat</h3>
			<p>
				To open a chat session, the widget asks for your <strong>name</strong>{" "}
				and <strong>email address</strong>. It also records technical details
				from your browser:
			</p>
			<ul>
				<li>
					browser user agent, which identifies the browser, version, operating
					system, and device type;
				</li>
				<li>interface language;</li>
				<li>time zone and time-zone offset;</li>
				<li>screen resolution and viewport size;</li>
				<li>whether cookies are enabled in your browser.</li>
			</ul>
			<p>
				These details help keep your conversation working across pages, show it
				correctly to support staff, and protect the service from abuse. The
				widget stores your contact-session ID in your browser&apos;s local
				storage under a key such as{" "}
				<code>askly_contact_session_&lt;organizationId&gt;</code> so the chat
				remembers you. That value is not an advertising cookie and is not shared
				with ad networks.
			</p>
			<h3>During a conversation</h3>
			<p>
				We store your messages, the assistant&apos;s replies, conversation
				status, and related records such as handoff requests to a human and
				customer-satisfaction ratings. The organization&apos;s help documents
				are searched to answer you, and your message content may be sent to the
				AI provider configured by the operator to generate a response.
			</p>
			<h3>Cookies and local storage</h3>
			<p>
				The Askly web app sets an httpOnly <code>askly_locale</code> cookie to
				remember your language choice for up to one year. When staff sign in,
				Clerk, the authentication provider, sets the cookies needed for
				authentication. The widget does not use advertising cookies, and this
				codebase contains no advertising or cross-site tracking.
			</p>
		</LegalSection>

		<LegalSection title="Why we use it">
			<ul>
				<li>
					to provide the chat, keep context, and hand off to a human when you
					ask;
				</li>
				<li>
					to protect the service: validate sessions, apply rate limits, and
					prevent abuse;
				</li>
				<li>
					to improve support quality through aggregated analytics,
					unanswered-question counts, and FAQ gap reports;
				</li>
				<li>to meet legal obligations that apply to a deployment.</li>
			</ul>
			<p>We do not sell personal data.</p>
		</LegalSection>

		<LegalSection title="How long we keep it">
			<ul>
				<li>
					Contact sessions are valid for <strong>24 hours</strong>. After that
					the session cannot be reused.
				</li>
				<li>
					Conversation records are kept until an operator deletes them.
					Operators can set <code>ASKLY_RETENTION_CONVERSATIONS_DAYS</code> to
					delete conversations, with their messages, handoff packets, ratings,
					and AI thread, after a number of days.
				</li>
				<li>
					Operators can set <code>ASKLY_RETENTION_ANALYTICS_DAYS</code> to
					delete analytics counters, unanswered questions, and FAQ digests.
				</li>
				<li>
					Both settings are disabled by default (<code>0</code>), so a
					deployment that does not configure them keeps data until an operator
					or visitor deletes it.
				</li>
				<li>
					When retention removes the last conversation of a contact session, the
					session itself is removed too.
				</li>
			</ul>
		</LegalSection>

		<LegalSection title="Where data is processed">
			<p>
				Askly stores data in the Convex deployment an operator configures, and
				Convex runs in the region the operator chooses. Self-hosters can label
				the region with <code>ASKLY_DATA_REGION</code> or{" "}
				<code>NEXT_PUBLIC_ASKLY_DATA_REGION</code>. Staff authentication is
				handled by Clerk, and AI generation by the provider the operator
				configures. Those providers process data under their own terms. A
				self-hosted deployment keeps data in infrastructure its operator
				controls.
			</p>
		</LegalSection>

		<LegalSection title="Your rights and choices">
			<p>
				From the chat menu, open <strong>Your privacy</strong> to:
			</p>
			<ul>
				<li>
					<strong>Export my data</strong> downloads a JSON file with your name,
					email, session creation time, stored browser metadata, and a list of
					your conversations.
				</li>
				<li>
					<strong>Delete my data</strong> removes your contact session and its
					conversations from the deployment&apos;s database, then returns you to
					the sign-in screen.
				</li>
			</ul>
			<p>
				You can stop using the chat at any time; expired sessions cannot be
				reused. Copies held by the AI provider or in infrastructure backups are
				governed by the operator&apos;s and provider&apos;s policies. Depending
				on where you live, you may also have rights to access, correct,
				restrict, object to, or receive a portable copy of your data; contact
				the organization whose site hosts the widget to exercise them. If you
				cannot use the chat controls, you can open an issue at{" "}
				<a href={ISSUES_URL} rel="noreferrer" target="_blank">
					github.com/senutpal/askly
				</a>
				.
			</p>
			<p>
				See also our <Link href="/terms">Terms of Use</Link>.
			</p>
		</LegalSection>

		<LegalSection title="Security">
			<p>
				Askly applies session validation, rate limits, and encrypted storage for
				provider credentials, but no service can promise perfect security. See{" "}
				<code>SECURITY.md</code> in the repository for the security policy.
				Report vulnerabilities privately through GitHub&apos;s{" "}
				<a href={SECURITY_URL} rel="noreferrer" target="_blank">
					Report a vulnerability
				</a>{" "}
				form, never in a public issue.
			</p>
		</LegalSection>

		<LegalSection title="Children">
			<p>
				Askly is not directed to children, and the widget is not intended for
				use by anyone under 13.
			</p>
		</LegalSection>

		<LegalSection title="Changes to this notice">
			<p>
				Material changes are recorded in the{" "}
				<Link href="/changelog">changelog</Link> and reflected in the date
				above. Because Askly is open source, you can inspect exactly what the
				software stores in the repository.
			</p>
		</LegalSection>
	</LegalShell>
);
