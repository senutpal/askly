import z from "zod";

export const widgetThemingSchema = z.object({
	colors: z.object({
		primary: z.string().optional(),
		background: z.string().optional(),
		text: z.string().optional(),
		surface: z.string().optional(),
	}),
	logo: z.string().optional(),
	font: z.string().optional(),
	position: z.enum(["bottom-right", "bottom-left"]),
	branding: z.object({
		name: z.string().optional(),
		url: z.string().optional(),
		showPoweredBy: z.boolean(),
	}),
});

export const proactiveTriggerSchema = z.object({
	id: z.string(),
	type: z.enum(["page", "dwell", "intent"]),
	matchUrl: z.string(),
	afterMs: z.number().int().min(0),
	keywords: z.string(),
	message: z.string().min(1, "Message is required"),
	action: z.enum(["prompt", "open-chat"]),
	maxPerSession: z.number().int().min(1),
	cooldownMs: z.number().int().min(0),
});

export const widgetSettingsSchema = z.object({
	greetMessage: z.string().min(1, "Greeting message is required"),
	defaultSuggestions: z.object({
		suggestion1: z.string().optional(),
		suggestion2: z.string().optional(),
		suggestion3: z.string().optional(),
	}),
	vapiSettings: z.object({
		assistantId: z.string().optional(),
		phoneNumber: z.string().optional(),
	}),
	theming: widgetThemingSchema,
	proactiveTriggers: z.array(proactiveTriggerSchema),
});

export type FormSchema = z.infer<typeof widgetSettingsSchema>;
export type WidgetThemingForm = z.infer<typeof widgetThemingSchema>;
export type ProactiveTriggerForm = z.infer<typeof proactiveTriggerSchema>;
