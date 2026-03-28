import { callOpenAI } from "../openai.client.ts";
import { enforceRateLimit } from "../rateLimiter.ts";
import { FixSchema, FixResult } from "../schema.ts";
import {
  FIX_SYSTEM_PROMPT,
  buildFixUserPrompt
} from "../prompts/fix.prompt.ts";
import {
  NonRetriableAIError,
  RetriableAIError
} from "../errors.ts";

function normalizeFixOutput(raw: any) {
  return {
    fixSummary:
      typeof raw.fixSummary === "string" && raw.fixSummary.trim().length > 0
        ? raw.fixSummary
        : "Fix summary could not be generated with sufficient detail.",

    patchSteps: Array.isArray(raw.patchSteps) && raw.patchSteps.length > 0
      ? raw.patchSteps
      : ["Review the affected code path and add necessary safeguards."],

    codeExample:
      typeof raw.codeExample === "string" && raw.codeExample.trim().length > 0
        ? raw.codeExample
        : "// No Example code for this"
  };
}

export async function runFixAgent(input: {
  service: string;
  rootCause: string;
  evidence: string[];
  assumptions: string[];
}): Promise<FixResult> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await enforceRateLimit();

      const raw = await callOpenAI(
        FIX_SYSTEM_PROMPT,
        buildFixUserPrompt(input)
      );

      const parsed = JSON.parse(raw);
      const normalized = normalizeFixOutput(parsed);

      return FixSchema.parse(normalized);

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

  throw new Error(`FixAgent failed after retries: ${String(lastError)}`);
}
