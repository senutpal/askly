"use client";

import { useAtomValue } from "jotai";
import { type RefObject, useEffect } from "react";
import { screenAtom, widgetOpenAtom } from "../atoms/widget-atoms";
import { postToParent } from "../lib/widget-post-message";

const FOCUSABLE_SELECTOR = [
	"a[href]",
	"button:not([disabled])",
	"input:not([disabled])",
	"select:not([disabled])",
	"textarea:not([disabled])",
	'[tabindex]:not([tabindex="-1"])',
].join(",");

export const useWidgetKeyboard = (
	containerRef: RefObject<HTMLElement | null>,
) => {
	const isOpen = useAtomValue(widgetOpenAtom);
	const screen = useAtomValue(screenAtom);

	useEffect(() => {
		const container = containerRef.current;
		if (!container || !isOpen) {
			return;
		}

		const composer =
			screen === "chat"
				? container.querySelector<HTMLElement>(
						"[data-askly-composer]:not([disabled])",
					)
				: null;
		(composer ?? container).focus();

		return () => {
			if (document.activeElement instanceof HTMLElement) {
				document.activeElement.blur();
			}
		};
	}, [containerRef, isOpen, screen]);

	useEffect(() => {
		if (!isOpen) {
			return;
		}

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				event.preventDefault();
				postToParent("askly:close");
				return;
			}

			if (event.key !== "Tab") {
				return;
			}

			const container = containerRef.current;
			if (!container) {
				return;
			}

			const focusable = Array.from(
				container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
			).filter((element) => element.getAttribute("aria-hidden") !== "true");
			const first = focusable.at(0);
			const last = focusable.at(-1);
			if (!first || !last) {
				event.preventDefault();
				container.focus();
				return;
			}

			const active = document.activeElement;
			if (event.shiftKey && (active === first || !container.contains(active))) {
				event.preventDefault();
				last.focus();
			} else if (
				!event.shiftKey &&
				(active === last || !container.contains(active))
			) {
				event.preventDefault();
				first.focus();
			}
		};

		document.addEventListener("keydown", handleKeyDown);
		return () => document.removeEventListener("keydown", handleKeyDown);
	}, [containerRef, isOpen]);
};
