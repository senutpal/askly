"use client";

import {
	getAllLanguages,
	getLanguageDirection,
	isLanguageSupported,
} from "@workspace/shared/config/languages";
import type { SupportedLanguage } from "@workspace/shared/types";
import { ChevronDown, Globe } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { LOCALE_PARAM } from "@/features/i18n/config";
import styles from "../styles/landing.module.css";

export const LocaleSwitcher = ({
	className,
	label,
	locale,
}: {
	className?: string;
	label: string;
	locale: SupportedLanguage;
}) => {
	const pathname = usePathname();
	const router = useRouter();

	return (
		<label
			className={`${styles.localePicker}${className ? ` ${className}` : ""}`}
			lang={locale}
			dir={getLanguageDirection(locale)}
		>
			<Globe aria-hidden className={styles.localeIcon} />
			<span className={styles.visuallyHidden}>{label}</span>
			<select
				className={styles.localeSelect}
				onChange={(event) => {
					if (!isLanguageSupported(event.target.value)) {
						return;
					}

					const params = new URLSearchParams(window.location.search);
					params.set(LOCALE_PARAM, event.target.value);
					router.push(`${pathname}?${params.toString()}`);
				}}
				value={locale}
			>
				{getAllLanguages().map((language) => (
					<option
						key={language.code}
						value={language.code}
						lang={language.code}
					>
						{language.nativeName}
					</option>
				))}
			</select>
			<ChevronDown aria-hidden className={styles.localeChevron} />
		</label>
	);
};
