import styles from "../styles/landing.module.css";
import { Logo } from "./logo";

type PreviewState = "success" | "warning" | "muted";

const threads = [
	{
		initials: "PN",
		name: "Priya Nair",
		subject: "SSO and a refund question",
		time: "2m",
		state: "Handoff",
		tone: "warning",
	},
	{
		initials: "AT",
		name: "Aiko Tanaka",
		subject: "Invoice for March",
		time: "8m",
		state: "Grounded",
		tone: "success",
	},
	{
		initials: "ML",
		name: "Marco Lind",
		subject: "Change plan mid-cycle",
		time: "24m",
		state: "Resolved",
		tone: "muted",
	},
] as const;

const stateClass: Record<PreviewState, string> = {
	success: styles.previewStateSuccess ?? "",
	warning: styles.previewStateWarning ?? "",
	muted: styles.previewStateMuted ?? "",
};

const metrics = [
	{ label: "Tokens", value: "1,284" },
	{ label: "Cost", value: "$0.0021" },
	{ label: "Latency", value: "940 ms" },
] as const;

const Inbox = () => (
	<aside className={styles.previewInbox}>
		<div className={styles.previewInboxHead}>
			<span>Inbox</span>
			<span className={styles.previewInboxCount}>3 open</span>
		</div>
		<div className={styles.previewFilters}>
			<span className={styles.previewFilterActive}>All</span>
			<span>Assigned</span>
			<span>Unresolved</span>
		</div>
		{threads.map((thread, index) => (
			<div
				key={thread.name}
				className={`${styles.previewThreadRow} ${index === 0 ? styles.previewThreadRowActive : ""}`}
			>
				<span className={styles.previewAvatar}>{thread.initials}</span>
				<div className={styles.previewThreadMeta}>
					<div className={styles.previewThreadTop}>
						<span>{thread.name}</span>
						<span className={styles.previewThreadTime}>{thread.time}</span>
					</div>
					<p>{thread.subject}</p>
					<span className={`${styles.previewState} ${stateClass[thread.tone]}`}>
						{thread.state}
					</span>
				</div>
			</div>
		))}
	</aside>
);

const Conversation = () => (
	<div className={styles.previewThread}>
		<div className={styles.previewThreadHeader}>
			<div>
				<p className={styles.previewContact}>Priya Nair</p>
				<p className={styles.previewContactMeta}>Web chat · 2 messages today</p>
			</div>
			<span className={styles.previewOpen}>Open</span>
		</div>
		<div className={styles.previewTimeline}>
			<div className={styles.previewQuestion}>
				<span className={styles.previewSpeaker}>Visitor · 2m ago</span>
				<p>
					Does the Team plan include SSO, and can we enforce it for everyone?
				</p>
			</div>
			<div className={styles.previewAnswer}>
				<div className={styles.previewAnswerHead}>
					<span>Askly</span>
					<span
						className={`${styles.previewBadge} ${styles.previewBadgeSuccess}`}
					>
						Grounded
					</span>
				</div>
				<p>
					Yes. SSO is included on the Team plan, and admins can require it for
					every member. <span className={styles.previewCitation}>[1]</span>
				</p>
				<div className={styles.previewSource}>
					<div className={styles.previewSourceHead}>
						<span className={styles.previewSourceTitle}>
							Security and access · p. 4
						</span>
						<span className={styles.previewLinkOk}>Link OK</span>
					</div>
					<p>
						“SSO is available on the Team plan. Admins can require SSO for every
						member under Settings → Security.”
					</p>
				</div>
				<div className={styles.previewChecks}>
					<span>No conflicts</span>
					<span>1 source cited</span>
					<span>Grounded</span>
				</div>
			</div>
			<div className={styles.previewQuestion}>
				<span className={styles.previewSpeaker}>Visitor · now</span>
				<p>We missed the 30-day window. Can you still refund the charge?</p>
			</div>
			<div className={styles.previewAnswer}>
				<div className={styles.previewAnswerHead}>
					<span>Askly</span>
					<span
						className={`${styles.previewBadge} ${styles.previewBadgeWarning}`}
					>
						Grounded refusal
					</span>
				</div>
				<p>
					The docs do not cover refunds after 30 days, so I won’t guess. I can
					pass this thread to the team.
				</p>
				<div className={styles.previewHandoff}>
					<span>Handoff ready</span>
					<span>Full thread and citations attached</span>
				</div>
			</div>
		</div>
		<div className={styles.previewRun}>
			<div className={styles.previewRunHead}>
				<span>Last answer run</span>
				<span>Stored with the thread</span>
			</div>
			<table className={styles.previewMetrics}>
				<thead>
					<tr>
						{metrics.map(({ label }) => (
							<th key={label}>{label}</th>
						))}
					</tr>
				</thead>
				<tbody>
					<tr>
						{metrics.map(({ label, value }) => (
							<td key={label}>{value}</td>
						))}
					</tr>
				</tbody>
			</table>
		</div>
	</div>
);

export const DashboardPreview = () => {
	return (
		<figure className={styles.dashboardPreview}>
			<div className={styles.previewFrame} aria-hidden="true">
				<div className={styles.previewBar}>
					<div className={styles.previewBrand}>
						<Logo size={18} />
						<span>Askly</span>
						<span className={styles.previewWorkspace}>Support</span>
					</div>
					<div className={styles.previewNav}>
						<span className={styles.previewNavActive}>Inbox</span>
						<span>Knowledge</span>
						<span>Analytics</span>
					</div>
					<div className={styles.previewLive}>
						<span className={styles.previewLiveDot} />
						Live
					</div>
				</div>
				<div className={styles.previewBody}>
					<Inbox />
					<Conversation />
				</div>
			</div>
			<figcaption className={styles.visuallyHidden}>
				Askly operator workspace showing an inbox, a cited answer with link
				verification, a grounded refusal handed to the team, and per-answer
				token, cost, and latency metrics.
			</figcaption>
		</figure>
	);
};
