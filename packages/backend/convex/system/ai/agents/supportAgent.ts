import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { Agent } from "@convex-dev/agent";
import { stepCountIs } from "ai";
import { components } from "../../../_generated/api";
import type { ActionCtx } from "../../../_generated/server";
import { DEFAULT_AI_MODEL } from "../../../lib/aiProviders";
import type { PedagogyMode } from "../../../lib/pedagogy";
import { getOrganizationLanguageModel } from "../config";
import { buildAgentInstructions } from "../languagePrompts";

export async function createSupportAgent(
	ctx: ActionCtx,
	organizationId: string,
	language: string,
	pedagogy?: PedagogyMode | null,
) {
	const { model, settings } = await getOrganizationLanguageModel(
		ctx,
		organizationId,
	);

	return new Agent(components.agent, {
		name: "Askly",
		languageModel: model,
		instructions: buildAgentInstructions(
			language,
			settings.strictGrounded,
			pedagogy,
		),
		stopWhen: stepCountIs(2),
	});
}

const defaultModel = createGoogleGenerativeAI()(DEFAULT_AI_MODEL);

export const supportAgent = new Agent(components.agent, {
	name: "Askly",
	languageModel: defaultModel,
	instructions: buildAgentInstructions("en"),
	stopWhen: stepCountIs(2),
});
