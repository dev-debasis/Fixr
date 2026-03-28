import { callGemini } from "../gemini.client.ts";
import { enforceRateLimit } from "../rateLimiter.ts";
import { ValidationSchema, ValidationResult } from "../schema.ts";
import {
  VALIDATION_SYSTEM_PROMPT,
  buildValidationUserPrompt
} from "../prompts/validation.prompt.ts";
import {
  NonRetriableAIError,
  RetriableAIError
} from "../errors.ts";

function flattenToStrings(value: any): string[] {
  if (!value) return [];

  if (Array.isArray(value) && value.every(v => typeof v === "string")) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(item => {
      if (typeof item === "string") return item;

      if (typeof item === "object") {
        return Object.values(item)
          .filter(v => typeof v === "string")
          .join(" - ");
      }

      return String(item);
    }).filter(Boolean);
  }

  if (typeof value === "object") {
    return [
      Object.values(value)
        .filter(v => typeof v === "string")
        .join(" - ")
    ];
  }

  return [String(value)];
}

function normalizeValidationOutput(raw: any) {
  const risks = flattenToStrings(raw.risks);
  const edgeCases = flattenToStrings(raw.edgeCases);
  const mitigations = flattenToStrings(raw.mitigations);

  return {
    risks: risks.length > 0
      ? risks
      : ["The fix may introduce unforeseen behavior under certain conditions."],

    edgeCases: edgeCases.length > 0
      ? edgeCases
      : ["Unexpected input or integration patterns may bypass safeguards."],

    mitigations: mitigations.length > 0
      ? mitigations
      : ["Add monitoring and defensive checks to detect anomalies early."]
  };
}


export async function runValidationAgent(input: {
  service: string;
  fixSummary: string;
  patchSteps: string[];
  codeExample: string;
}): Promise<ValidationResult> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await enforceRateLimit();

      const raw = await callGemini(
        VALIDATION_SYSTEM_PROMPT,
        buildValidationUserPrompt(input)
      );

      const parsed = JSON.parse(raw);
      const normalized = normalizeValidationOutput(parsed);
      return ValidationSchema.parse(normalized);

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
    `ValidationAgent failed after retries: ${String(lastError)}`
  );
}
