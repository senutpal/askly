import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { Agent } from "@convex-dev/agent";
import { stepCountIs } from "ai";
import { components } from "../../../_generated/api";
import type { ActionCtx } from "../../../_generated/server";
import { DEFAULT_AI_MODEL } from "../../../lib/aiProviders";
import { getOrganizationLanguageModel } from "../config";
import { SEARCH_INTERPRETER_PROMPT, SUPPORT_AGENT_PROMPT } from "../constants";

const instructions = `${SUPPORT_AGENT_PROMPT}\n${SEARCH_INTERPRETER_PROMPT}`;

export async function createSupportAgent(
	ctx: ActionCtx,
	organizationId: string,
) {
	const { model } = await getOrganizationLanguageModel(ctx, organizationId);

	return new Agent(components.agent, {
		name: "Askly",
		languageModel: model,
		instructions,
		stopWhen: stepCountIs(2),
	});
}

const google = createGoogleGenerativeAI({ apiKey: "PLACEHOLDER_FOR_INIT" });
const defaultModel = google(DEFAULT_AI_MODEL);

export const supportAgent = new Agent(components.agent, {
	name: "Askly",
	languageModel: defaultModel,
	instructions,
	stopWhen: stepCountIs(2),
});
