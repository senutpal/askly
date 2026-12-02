import type { ProactiveTrigger } from "@workspace/shared/proactive";
import type { ProactiveTriggerForm } from "../schema";

const clean = (value: string | undefined): string | undefined => {
	const trimmed = value?.trim();
	return trimmed ? trimmed : undefined;
};

const toNonNegativeInt = (
	value: number | undefined,
	fallback: number,
): number =>
	Number.isFinite(value)
		? Math.max(0, Math.round(value ?? fallback))
		: fallback;

export const emptyProactiveTrigger = (): ProactiveTriggerForm => ({
	id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
	type: "page",
	matchUrl: "",
	afterMs: 3000,
	keywords: "",
	message: "",
	action: "prompt",
	maxPerSession: 1,
	cooldownMs: 0,
});

export const toProactiveTriggerForm = (
	trigger: ProactiveTrigger,
): ProactiveTriggerForm => ({
	id: trigger.id ?? "",
	type: trigger.type,
	matchUrl: trigger.match?.url ?? "",
	afterMs: trigger.match?.afterMs ?? 3000,
	keywords: (trigger.match?.keywords ?? []).join(", "),
	message: trigger.message,
	action: trigger.action ?? "prompt",
	maxPerSession: trigger.limits?.maxPerSession ?? 1,
	cooldownMs: trigger.limits?.cooldownMs ?? 0,
});

export const buildProactiveTriggersPayload = (
	triggers: ProactiveTriggerForm[],
): ProactiveTrigger[] =>
	triggers
		.map((trigger) => {
			const message = trigger.message.trim();
			const match: ProactiveTrigger["match"] =
				trigger.type === "page"
					? { url: trigger.matchUrl.trim() }
					: trigger.type === "dwell"
						? { afterMs: toNonNegativeInt(trigger.afterMs, 0) }
						: {
								keywords: trigger.keywords
									.split(",")
									.map((keyword) => keyword.trim())
									.filter(Boolean),
							};
			return {
				...(clean(trigger.id) ? { id: clean(trigger.id) } : {}),
				type: trigger.type,
				match,
				message,
				action: trigger.action,
				limits: {
					maxPerSession: Math.max(
						1,
						toNonNegativeInt(trigger.maxPerSession, 1),
					),
					cooldownMs: toNonNegativeInt(trigger.cooldownMs, 0),
				},
			};
		})
		.filter((trigger) => trigger.message.length > 0);
