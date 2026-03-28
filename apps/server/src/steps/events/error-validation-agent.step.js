import { connectDB } from "../../db/index.js";
import { ErrorModel } from "../../models/error.model.js";
import { runValidationAgent } from "../../../ai/agents/validation.agent.ts";
import { NonRetriableAIError } from "../../../ai/errors.ts";

export const config = {
  name: "errorValidationAgent",
  type: "event",
  description: "AI agent that validates fix and identifies risks",
  subscribes: ["error.fix.generated"],
  emits: ["error.validated"]
};

export const handler = async (input, { logger, emit }) => {
  await connectDB();

  const { errorId } = input;

  if (!errorId) {
    logger.error("Missing errorId in validation payload");
    return;
  }

  const errorRecord = await ErrorModel.findOne({ errorId });

  if (
    !errorRecord ||
    !errorRecord.aiResult.fixSummary ||
    !errorRecord.aiResult.patch
  ) {
    logger.error(`Cannot validate fix for ${errorId}`);
    return;
  }

  try {
    logger.info(`Running Validation Agent for ${errorId}`);

    const result = await runValidationAgent({
      service: errorRecord.service,
      fixSummary: errorRecord.aiResult.fixSummary,
      patchSteps: errorRecord.aiResult.patch,
      codeExample: errorRecord.codeExample || ""
    });

    errorRecord.aiResult.risks = result.risks;
    errorRecord.aiResult.edgeCases = result.edgeCases;
    errorRecord.aiResult.mitigations = result.mitigations;
    errorRecord.status = "validated";

    await errorRecord.save();

    await emit({
      topic: "error.validated",
      data: { errorId }
    });

  } catch (err) {
    if (err instanceof NonRetriableAIError) {
      logger.error(`Validation agent quota exceeded for ${errorId}`);
      errorRecord.status = "ai_failed_quota";
      await errorRecord.save();
      return;
    }

    logger.error("Validation Agent failed", { err });
    errorRecord.status = "ai_failed_internal";
    await errorRecord.save();
  }
};
