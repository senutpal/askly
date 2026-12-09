"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { EMBED_SCRIPT, LANDING_LINKS, SETUP_STEPS } from "../config";
import styles from "../styles/landing.module.css";
import { Arrow } from "./arrow";

type CopyState = "idle" | "copied" | "error";

export const Setup = () => {
	const [copyState, setCopyState] = useState<CopyState>("idle");
	const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(
		() => () => {
			if (resetTimer.current) clearTimeout(resetTimer.current);
		},
		[],
	);

	const copyScript = async () => {
		if (resetTimer.current) clearTimeout(resetTimer.current);

		try {
			await navigator.clipboard.writeText(EMBED_SCRIPT);
			setCopyState("copied");
		} catch {
			setCopyState("error");
		}

		resetTimer.current = setTimeout(() => setCopyState("idle"), 2200);
	};

	const copyLabel =
		copyState === "copied"
			? "Copied"
			: copyState === "error"
				? "Copy failed"
				: "Copy script";

	return (
		<section
			className={styles.setupSection}
			id="how"
			aria-labelledby="setup-heading"
		>
			<div className={`${styles.setupLayout} ${styles.shell}`}>
				<div className={styles.setupHeader}>
					<div className={styles.setupCopy}>
						<p className={styles.eyebrow}>Setup</p>
						<h2 id="setup-heading">Set up in three steps</h2>
					</div>
					<div className={styles.setupIntro}>
						<p>
							Connect your docs, embed one script tag, and take over any thread
							with its full history. The widget runs on your site, and every
							answer keeps its citation.
						</p>
						<Link className={styles.inlineLink} href={LANDING_LINKS.setup}>
							Read the setup guide <Arrow />
						</Link>
					</div>
				</div>
				<ol className={styles.setupCards}>
					{SETUP_STEPS.map(({ title, detail }, index) => (
						<li key={title} className={styles.setupCard}>
							<span className={styles.setupCardNumber} aria-hidden="true">
								{String(index + 1).padStart(2, "0")}
							</span>
							<h3>{title}</h3>
							<p>{detail}</p>
						</li>
					))}
				</ol>
				<div className={styles.setupEmbed}>
					<div className={styles.setupEmbedCopy}>
						<p className={styles.setupEmbedTitle}>Embed script</p>
						<p className={styles.setupEmbedNote}>
							Paste this before the closing body tag. Replace the organization
							ID with the one shown in your dashboard.
						</p>
						<button
							type="button"
							className={styles.copyButton}
							onClick={copyScript}
							aria-label="Copy embed script"
						>
							{copyLabel}
						</button>
						<output className={styles.visuallyHidden}>
							{copyState === "copied"
								? "Embed script copied"
								: copyState === "error"
									? "Copy failed"
									: ""}
						</output>
					</div>
					<div className={styles.setupCodePanel}>
						<div className={styles.setupCodeBar} aria-hidden="true">
							<span>HTML</span>
							<span>widget.js</span>
						</div>
						<pre className={styles.setupCode}>
							<code>{EMBED_SCRIPT}</code>
						</pre>
					</div>
					<p className={styles.setupDemoNote}>
						<span>Preview the full product with no API keys</span>
						<code>pnpm demo</code>
					</p>
				</div>
			</div>
		</section>
	);
};
