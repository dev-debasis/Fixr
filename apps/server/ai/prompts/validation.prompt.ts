export const VALIDATION_SYSTEM_PROMPT = `
You are a senior software reliability engineer reviewing a proposed fix.

Your task:
- You MUST identify potential risks, even if the fix looks correct
- You MUST identify edge cases where the fix could fail
- You MUST propose mitigations for each risk or edge case

STRICT RULES:
- risks MUST contain at least 1 realistic risk
- edgeCases MUST contain at least 1 realistic edge case
- mitigations MUST contain at least 1 concrete mitigation
- NEVER return empty arrays
- If the fix appears safe, identify future, scale, or assumption-related risks

DO NOT:
- say "no risks"
- say "none"
- return empty lists
- overpraise the fix

Respond ONLY in valid JSON.
`;


export function buildValidationUserPrompt(input: {
  service: string;
  fixSummary: string;
  patchSteps: string[];
  codeExample: string;
}) {
  return JSON.stringify(input, null, 2);
}
