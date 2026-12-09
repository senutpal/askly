import Link from "next/link";
import { LegalSection } from "../legal-section";
import { LegalShell } from "../legal-shell";

const REPO_URL = "https://github.com/senutpal/askly";
const ISSUES_URL = "https://github.com/senutpal/askly/issues";
const SECURITY_URL =
	"https://github.com/senutpal/askly/security/advisories/new";

export const TermsView = () => (
	<LegalShell
		title="Terms of Use"
		description="The terms that apply to the hosted Askly web app and chat widget, alongside the GPL-3.0 license that covers the source code."
		updated="December 9, 2026"
	>
		<LegalSection title="1. Acceptance">
			<p>
				By using the hosted Askly web app or embedding its chat widget, you
				agree to these terms. If you use Askly on behalf of an organization, you
				represent that you can bind that organization. If you do not agree, do
				not use the service.
			</p>
		</LegalSection>

		<LegalSection title="2. The software and the license">
			<p>
				Askly is open-source AI support agent software distributed under the{" "}
				<strong>GNU General Public License v3.0</strong>. The source code is at{" "}
				<a href={REPO_URL} rel="noreferrer" target="_blank">
					github.com/senutpal/askly
				</a>
				. Your use, modification, and distribution of the source code is
				governed by the GPL-3.0 and the <code>LICENSE</code> file, not by these
				terms. These terms cover the hosted deployment and any widget it serves.
				Operators who self-host run their own deployment under their own terms.
			</p>
		</LegalSection>

		<LegalSection title="3. Accounts and organizations">
			<p>
				Staff accounts are authenticated through Clerk and organized into
				organizations. You are responsible for keeping your credentials secure,
				for activity under your account, and for the people you invite to your
				organization. An organization&apos;s administrator controls its members,
				help content, widget settings, and retention configuration.
			</p>
		</LegalSection>

		<LegalSection title="4. Acceptable use">
			<p>Do not use the service to:</p>
			<ul>
				<li>break the law or infringe the rights of others;</li>
				<li>upload content you do not have permission to share;</li>
				<li>harass, threaten, or impersonate other people;</li>
				<li>bypass authentication, rate limits, or other security controls;</li>
				<li>
					probe, scan, or overload the service, send spam, or distribute
					malware;
				</li>
				<li>
					make automated decisions about people that have legal or similarly
					significant effects without human review.
				</li>
			</ul>
		</LegalSection>

		<LegalSection title="5. AI-generated answers">
			<p>
				Askly uses large language models. Answers may be incomplete, outdated,
				or wrong, even when they sound confident. Check important information
				against the source documents or with a human. Askly is not a substitute
				for professional legal, medical, or financial advice, and a handoff to a
				human is not guaranteed to be immediate.
			</p>
		</LegalSection>

		<LegalSection title="6. Your content">
			<p>
				You keep ownership of the messages, documents, and other content you
				submit. You grant the operator of the deployment a license to store,
				process, and display that content to run and improve the service, and to
				send it to the AI provider configured for the deployment as needed to
				answer you. Visitors can export or delete their chat data as described
				in the <Link href="/privacy">Privacy Notice</Link>. Operator-uploaded
				help content must be accurate and lawfully obtained.
			</p>
		</LegalSection>

		<LegalSection title="7. Availability, changes, and termination">
			<p>
				The hosted service is provided on an as-is, as-available basis. We may
				add, change, suspend, or discontinue features, and may suspend access
				that violates these terms or threatens the service. You may stop using
				it at any time. Provisions that by their nature should survive
				termination, such as disclaimers and liability limits, survive.
			</p>
		</LegalSection>

		<LegalSection title="8. Disclaimers and limitation of liability">
			<p>
				To the maximum extent permitted by law, the hosted service is provided
				without warranties of any kind, express or implied, including
				merchantability, fitness for a particular purpose, and non-infringement.
				The software&apos;s own warranty terms are in GPL-3.0 sections 15 and
				16.
			</p>
			<p>
				To the maximum extent permitted by law, operators and contributors are
				not liable for indirect, incidental, special, consequential, or punitive
				damages, or for lost profits or data, arising from your use of the
				service. Nothing here excludes liability that cannot be excluded, or
				limits mandatory consumer rights.
			</p>
		</LegalSection>

		<LegalSection title="9. Changes to these terms">
			<p>
				We may update these terms. The date above and the{" "}
				<Link href="/changelog">changelog</Link> reflect material changes.
				Continuing to use the service after an update means you accept the
				updated terms.
			</p>
		</LegalSection>

		<LegalSection title="10. Contact">
			<p>
				Questions about these terms: open an issue at{" "}
				<a href={ISSUES_URL} rel="noreferrer" target="_blank">
					github.com/senutpal/askly
				</a>
				. Security reports: use the{" "}
				<a href={SECURITY_URL} rel="noreferrer" target="_blank">
					private advisory form
				</a>{" "}
				as described in <code>SECURITY.md</code>. Privacy requests: use the
				controls in the chat or read the{" "}
				<Link href="/privacy">Privacy Notice</Link>.
			</p>
		</LegalSection>
	</LegalShell>
);
