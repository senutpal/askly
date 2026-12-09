"use client";

import {
	getAllLanguages,
	isLanguageSupported,
} from "@workspace/shared/config/languages";
import type { SupportedLanguage } from "@workspace/shared/types";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@workspace/ui";
import { Globe } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

const buildLocalePath = (
	pathname: string,
	locale: SupportedLanguage,
): string => {
	const segments = pathname.split("/").filter(Boolean);

	if (segments[0] !== "help") {
		return `/help/${locale}`;
	}

	const rest = segments.slice(2);
	return `/${["help", locale, ...rest].join("/")}`;
};

export const LanguageSwitcher = ({
	currentLocale,
	label,
}: {
	currentLocale: SupportedLanguage;
	label: string;
}) => {
	const pathname = usePathname();
	const router = useRouter();

	return (
		<Select
			value={currentLocale}
			onValueChange={(value) => {
				if (!isLanguageSupported(value)) {
					return;
				}

				router.push(buildLocalePath(pathname, value));
			}}
		>
			<SelectTrigger
				aria-label={label}
				className="min-h-10 w-[8.5rem] gap-2 rounded-lg px-3 sm:w-[9.5rem]"
			>
				<Globe aria-hidden="true" className="size-4 shrink-0 text-ink-subtle" />
				<SelectValue />
			</SelectTrigger>
			<SelectContent align="end" className="rounded-lg">
				{getAllLanguages().map((language) => (
					<SelectItem
						key={language.code}
						value={language.code}
						lang={language.code}
					>
						{language.nativeName}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
};
