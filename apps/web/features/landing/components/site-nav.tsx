"use client";

import { SignInButton, SignUpButton } from "@clerk/nextjs";
import { dark } from "@clerk/themes";
import { getLanguageDirection } from "@workspace/shared/config/languages";
import type { SupportedLanguage } from "@workspace/shared/types";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { LandingNavMessages } from "@/features/i18n/messages";
import { LANDING_LINKS } from "../config";
import styles from "../styles/landing.module.css";
import { Arrow } from "./arrow";
import { LocaleSwitcher } from "./locale-switcher";
import { Logo } from "./logo";

const focusableSelector = "a[href], button:not([disabled])";

const isCurrentTabClick = (event: React.MouseEvent<HTMLAnchorElement>) =>
	event.button === 0 &&
	!event.altKey &&
	!event.ctrlKey &&
	!event.metaKey &&
	!event.shiftKey;

export const SiteNav = ({
	copy,
	locale,
}: {
	copy: LandingNavMessages;
	locale: SupportedLanguage;
}) => {
	const [open, setOpen] = useState(false);
	const navRef = useRef<HTMLElement>(null);
	const brandRef = useRef<HTMLAnchorElement>(null);
	const toggleRef = useRef<HTMLButtonElement>(null);
	const lastFocusedRef = useRef<HTMLElement | null>(null);

	useEffect(() => {
		const handleFocusIn = (event: FocusEvent) => {
			if (
				event.target instanceof HTMLElement &&
				navRef.current?.contains(event.target)
			) {
				lastFocusedRef.current = event.target;
			} else {
				lastFocusedRef.current = null;
			}
		};

		document.addEventListener("focusin", handleFocusIn);
		return () => document.removeEventListener("focusin", handleFocusIn);
	}, []);

	useEffect(() => {
		const media = window.matchMedia("(max-width: 760px)");
		const handleBreakpointChange = (event: MediaQueryListEvent) => {
			const activeElement = document.activeElement;
			const candidate =
				activeElement instanceof HTMLElement &&
				navRef.current?.contains(activeElement)
					? activeElement
					: lastFocusedRef.current;

			if (event.matches) {
				const isDesktopLink =
					candidate instanceof HTMLElement &&
					candidate !== brandRef.current &&
					candidate !== toggleRef.current &&
					!candidate.closest("#landing-mobile-menu");

				if (isDesktopLink) {
					toggleRef.current?.focus();
				}
				return;
			}

			const focusLost =
				candidate === toggleRef.current ||
				(candidate instanceof HTMLElement &&
					Boolean(candidate.closest("#landing-mobile-menu")));

			setOpen(false);

			if (focusLost) brandRef.current?.focus();
		};

		media.addEventListener("change", handleBreakpointChange);

		return () => media.removeEventListener("change", handleBreakpointChange);
	}, []);

	useEffect(() => {
		if (!open) return;

		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";

		return () => {
			document.body.style.overflow = previousOverflow;
		};
	}, [open]);

	const direction = getLanguageDirection(locale);

	const closeMenu = () => setOpen(false);

	const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
		if (!open) return;

		if (event.key === "Escape") {
			event.preventDefault();
			setOpen(false);
			toggleRef.current?.focus();
			return;
		}

		if (event.key !== "Tab") return;

		const focusable = Array.from(
			navRef.current?.querySelectorAll<HTMLElement>(focusableSelector) ?? [],
		).filter((element) => element.offsetParent !== null);

		const first = focusable.at(0);
		const last = focusable.at(-1);

		if (!first || !last) return;

		if (event.shiftKey && document.activeElement === first) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && document.activeElement === last) {
			event.preventDefault();
			first.focus();
		}
	};

	return (
		<header
			className={`${styles.header} ${styles.shell} ${open ? styles.headerOpen : ""}`}
		>
			<nav
				ref={navRef}
				className={styles.nav}
				aria-label={copy.ariaLabel}
				lang={locale}
				dir={direction}
				onKeyDown={handleKeyDown}
			>
				<a
					ref={brandRef}
					className={styles.brand}
					href={LANDING_LINKS.top}
					aria-label={copy.brandHome}
					onClick={closeMenu}
				>
					<Logo size={22} />
					<span lang="en">Askly</span>
				</a>
				<div className={styles.navLinks}>
					<Link href={LANDING_LINKS.docs}>{copy.docs}</Link>
					<a href={LANDING_LINKS.github} lang="en">
						GitHub
					</a>
				</div>
				<div className={styles.navActions}>
					<LocaleSwitcher
						className={styles.navLocale}
						label={copy.language}
						locale={locale}
					/>
					<SignInButton mode="modal" appearance={{ baseTheme: dark }}>
						<button type="button" className={styles.signIn}>
							{copy.signIn}
						</button>
					</SignInButton>
					<SignUpButton mode="modal" appearance={{ baseTheme: dark }}>
						<button type="button" className={styles.navCta} lang="en">
							Get started
						</button>
					</SignUpButton>
				</div>
				<button
					ref={toggleRef}
					type="button"
					className={styles.menuToggle}
					aria-expanded={open}
					aria-controls="landing-mobile-menu"
					onClick={() => {
						if (!open) toggleRef.current?.focus();
						setOpen((value) => !value);
					}}
				>
					<span className={styles.visuallyHidden}>
						{open ? copy.closeMenu : copy.menu}
					</span>
					<span
						className={`${styles.menuIcon} ${open ? styles.menuIconOpen : ""}`}
						aria-hidden="true"
					>
						<span />
						<span />
						<span />
					</span>
				</button>
				<div
					id="landing-mobile-menu"
					className={styles.mobileLinks}
					hidden={!open}
				>
					<Link
						href={LANDING_LINKS.docs}
						onClick={(event) => {
							if (isCurrentTabClick(event)) closeMenu();
						}}
					>
						{copy.docs} <Arrow />
					</Link>
					<a
						href={LANDING_LINKS.github}
						lang="en"
						onClick={(event) => {
							if (isCurrentTabClick(event)) closeMenu();
						}}
					>
						GitHub <Arrow />
					</a>
					<LocaleSwitcher
						className={styles.mobileLocale}
						label={copy.language}
						locale={locale}
					/>
					<SignInButton mode="modal" appearance={{ baseTheme: dark }}>
						<button
							type="button"
							className={styles.mobileSignIn}
							onClick={closeMenu}
						>
							{copy.signIn}
						</button>
					</SignInButton>
					<SignUpButton mode="modal" appearance={{ baseTheme: dark }}>
						<button
							type="button"
							className={styles.mobileCta}
							lang="en"
							onClick={closeMenu}
						>
							Get started <Arrow />
						</button>
					</SignUpButton>
				</div>
			</nav>
		</header>
	);
};
