import type { ColorScheme, ThemeMode } from "../types/index.js";

export const DEFAULT_LIGHT_COLORS: ColorScheme = {
	primary: "#6366f1",
	secondary: "#8b5cf6",
	accent: "#ec4899",
	background: "#ffffff",
	foreground: "#0f172a",
};

export const DEFAULT_DARK_COLORS: ColorScheme = {
	primary: "#818cf8",
	secondary: "#a78bfa",
	accent: "#f472b6",
	background: "#0f172a",
	foreground: "#f8fafc",
};

export function getDefaultColors(mode: ThemeMode): ColorScheme {
	return mode === "dark" ? DEFAULT_DARK_COLORS : DEFAULT_LIGHT_COLORS;
}

export function isValidHexColor(color: string): boolean {
	return /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(color);
}

export function hexToRgb(
	hex: string,
): { r: number; g: number; b: number } | null {
	const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
	const r = result?.[1];
	const g = result?.[2];
	const b = result?.[3];
	if (r === undefined || g === undefined || b === undefined) {
		return null;
	}
	return {
		r: parseInt(r, 16),
		g: parseInt(g, 16),
		b: parseInt(b, 16),
	};
}
