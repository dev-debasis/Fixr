import { z } from "zod";

export const RootCauseSchema = z.object({
  rootCause: z.string().min(5),
  evidence: z.array(z.string()).min(1),
  assumptions: z.array(z.string()).min(1)
});

export type RootCauseResult = z.infer<typeof RootCauseSchema>;


export const FixSchema = z.object({
  fixSummary: z.string().min(8),
  patchSteps: z.array(z.string()).min(1),
  codeExample: z.string().min(2)
});

export type FixResult = z.infer<typeof FixSchema>;


export const ValidationSchema = z.object({
  risks: z.array(z.string()).min(1),
  edgeCases: z.array(z.string()).min(1),
  mitigations: z.array(z.string()).min(1)
});

export type ValidationResult = z.infer<typeof ValidationSchema>;
