import { callGemini } from "../gemini.client.ts";
import { enforceRateLimit } from "../rateLimiter.ts";
import { RootCauseSchema, RootCauseResult } from "../schema.ts";
import {
  ROOT_CAUSE_SYSTEM_PROMPT,
  buildRootCauseUserPrompt
} from "../prompts/rootCause.prompt.ts";
import {
  NonRetriableAIError,
  RetriableAIError
} from "../errors.ts";


function normalizeRootCauseOutput(raw: any) {
  return {
    rootCause: typeof raw.rootCause === "string" ? raw.rootCause : "",
    evidence: Array.isArray(raw.evidence)
      ? raw.evidence
      : typeof raw.evidence === "string"
        ? [raw.evidence]
        : [],
    assumptions: Array.isArray(raw.assumptions)
      ? raw.assumptions
      : typeof raw.assumptions === "string"
        ? [raw.assumptions]
        : []
  };
}


export async function runRootCauseAgent(input: {
  service: string;
  classification: string;
  stack: string;
}): Promise<RootCauseResult> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await enforceRateLimit();

      const raw = await callGemini(
        ROOT_CAUSE_SYSTEM_PROMPT,
        buildRootCauseUserPrompt(input)
      );

      const parsed = JSON.parse(raw);
      const normalized = normalizeRootCauseOutput(parsed);
      return RootCauseSchema.parse(normalized);

    } catch (err) {
      lastError = err;

      if (err instanceof NonRetriableAIError) {
        throw err;
      }

      if (!(err instanceof RetriableAIError)) {
        throw err;
      }
    }
  }

  throw new Error(
    `RootCauseAgent failed after retries: ${String(lastError)}`
  );
}
