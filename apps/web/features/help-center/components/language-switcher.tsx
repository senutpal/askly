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
				className="h-9 w-[9.5rem] gap-2 rounded-xl border-border/60 bg-background/60"
				size="sm"
			>
				<Globe className="h-4 w-4 shrink-0 text-muted-foreground" />
				<SelectValue />
			</SelectTrigger>
			<SelectContent align="end" className="rounded-xl">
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
