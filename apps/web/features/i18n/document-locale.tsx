"use client";

import { getLanguageDirection } from "@workspace/shared/config/languages";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { documentLocale } from "./document";

export const DocumentLocale = () => {
	const pathname = usePathname();
	const locale = documentLocale(pathname);

	useEffect(() => {
		document.documentElement.lang = locale;
		document.documentElement.dir = getLanguageDirection(locale);
	}, [locale]);

	return null;
};
