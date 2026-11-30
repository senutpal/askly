import { z } from "zod";

export function isValidEmail(email: string): boolean {
	const emailSchema = z.string().email();
	return emailSchema.safeParse(email).success;
}

export function isValidUrl(url: string): boolean {
	const urlSchema = z.string().url();
	return urlSchema.safeParse(url).success;
}

export function isValidPhone(phone: string): boolean {
	const phoneRegex = /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/;
	return phoneRegex.test(phone);
}

export function isValidFileSize(
	sizeInBytes: number,
	maxSizeMB: number,
): boolean {
	const maxSizeBytes = maxSizeMB * 1024 * 1024;
	return sizeInBytes <= maxSizeBytes;
}

export function isValidFileType(
	filename: string,
	allowedTypes: string[],
): boolean {
	const extension = filename.split(".").pop()?.toLowerCase();
	return extension ? allowedTypes.includes(extension) : false;
}

export function isValidSlug(slug: string): boolean {
	const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
	return slugRegex.test(slug);
}

export function isEmpty(value: unknown): boolean {
	if (value === null || value === undefined) return true;
	if (typeof value === "string") return value.trim().length === 0;
	if (Array.isArray(value)) return value.length === 0;
	if (typeof value === "object") return Object.keys(value).length === 0;
	return false;
}
