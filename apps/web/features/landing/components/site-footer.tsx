import type { SupportedLanguage } from "@workspace/shared/types";
import Link from "next/link";
import type { LandingFooterMessages } from "@/features/i18n/messages";
import { LANDING_LINKS } from "../config";
import styles from "../styles/landing.module.css";
import { LocaleSwitcher } from "./locale-switcher";
import { Logo } from "./logo";

export const SiteFooter = ({
	brandHome,
	copy,
	locale,
}: {
	brandHome: string;
	copy: LandingFooterMessages;
	locale: SupportedLanguage;
}) => {
	return (
		<footer className={styles.siteFooter}>
			<div className={`${styles.shell} ${styles.footerRow}`}>
				<a
					className={`${styles.brand} ${styles.footerBrand}`}
					href={LANDING_LINKS.top}
					aria-label={brandHome}
				>
					<Logo size={16} />
					<span>Askly</span>
				</a>
				<p>© 2026 Askly</p>
				<LocaleSwitcher
					className={styles.footerLocale}
					label={copy.language}
					locale={locale}
				/>
				<nav aria-label={copy.ariaLabel}>
					<Link href={LANDING_LINKS.docs}>{copy.docs}</Link>
					<a href={LANDING_LINKS.github}>GitHub</a>
				</nav>
			</div>
		</footer>
	);
};
