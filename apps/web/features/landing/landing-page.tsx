import { SignUpButton } from "@clerk/nextjs";
import { dark } from "@clerk/themes";
import { getLanguageDirection } from "@workspace/shared/config/languages";
import Link from "next/link";
import { getUiMessages } from "@/features/i18n/messages";
import { getRequestLocale } from "@/features/i18n/server";
import { Arrow } from "./components/arrow";
import { ChatDemo } from "./components/chat-demo";
import { DashboardPreview } from "./components/dashboard-preview";
import { Landscape } from "./components/landscape";
import { Setup } from "./components/setup";
import { SiteFooter } from "./components/site-footer";
import { SiteNav } from "./components/site-nav";
import { LANDING_LINKS } from "./config";
import { inter } from "./font";
import styles from "./styles/landing.module.css";

export const LandingPage = async () => {
	const locale = await getRequestLocale();
	const copy = getUiMessages(locale);
	const direction = getLanguageDirection(locale);

	return (
		<div
			className={`${inter.variable} ${styles.page}`}
			data-landing
			lang="en"
			dir="ltr"
		>
			<a className={styles.skipLink} href="#main" lang={locale} dir={direction}>
				{copy.landing.skipToContent}
			</a>
			<Landscape />
			<SiteNav copy={copy.landing.nav} locale={locale} />
			<main id="main" className={styles.main} tabIndex={-1}>
				<section
					className={styles.hero}
					id="top"
					aria-labelledby="hero-heading"
				>
					<div className={styles.heroCopy}>
						<h1 id="hero-heading">
							Answers from
							<br /> your docs
						</h1>
						<p>
							Askly answers customer questions strictly from your documentation
							and cites the passage behind each reply. When the docs do not
							cover a question, it refuses instead of guessing. It replies in
							your customer’s language, and hands the full thread to your team
							when a person is needed.
						</p>
						<div className={styles.heroActions}>
							<SignUpButton mode="modal" appearance={{ baseTheme: dark }}>
								<button
									type="button"
									className={styles.startLink}
									lang={locale}
									dir={direction}
								>
									{copy.landing.getStarted} <Arrow />
								</button>
							</SignUpButton>
							<Link className={styles.heroDocs} href={LANDING_LINKS.docs}>
								Read docs <Arrow />
							</Link>
						</div>
					</div>
					<DashboardPreview />
				</section>
				<ChatDemo />
				<Setup />
			</main>
			<SiteFooter
				brandHome={copy.landing.nav.brandHome}
				copy={copy.landing.footer}
				locale={locale}
			/>
		</div>
	);
};
