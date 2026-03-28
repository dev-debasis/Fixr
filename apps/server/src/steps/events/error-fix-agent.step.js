import { connectDB } from "../../db/index.js";
import { ErrorModel } from "../../models/error.model.js";
import { runFixAgent } from "../../../ai/agents/fix.agent.ts";
import { NonRetriableAIError } from "../../../ai/errors.ts";

export const config = {
  name: "errorFixAgent",
  type: "event",
  description: "AI agent that generates fix recommendations",
  subscribes: ["error.rootcause.generated"],
  emits: ["error.fix.generated"]
};

export const handler = async (input, { logger, emit }) => {
  await connectDB();

  const { errorId } = input;

  if (!errorId) {
    logger.error("Missing errorId in fix agent payload");
    return;
  }

  const errorRecord = await ErrorModel.findOne({ errorId });

  if (!errorRecord || !errorRecord.aiResult.rootCause) {
    logger.error(`Cannot generate fix for ${errorId}`);
    return;
  }

  try {
    logger.info(`Running Fix Synthesizer Agent for ${errorId}`);

    const result = await runFixAgent({
      service: errorRecord.service,
      rootCause: errorRecord.aiResult.rootCause,
      evidence: errorRecord.aiResult.analysisEvidence || [],
      assumptions: errorRecord.aiResult.analysisAssumptions || []
    });

    errorRecord.aiResult.fixSummary = result.fixSummary;
    errorRecord.aiResult.patch = result.patchSteps;
    errorRecord.aiResult.codeExample = result.codeExample;
    errorRecord.status = "fix_generated";

    await errorRecord.save();

    await emit({
      topic: "error.fix.generated",
      data: { errorId }
    });

  } catch (err) {
    if (err instanceof NonRetriableAIError) {
      logger.error(`Fix agent quota exceeded for ${errorId}`);
      errorRecord.status = "ai_failed_quota";
      await errorRecord.save();
      return;
    }
    if (err?.name === "ValidationError") {
      logger.error("Schema validation failed, not retrying", { err });
      errorRecord.status = "ai_failed_internal";
      await errorRecord.save();
      return;
    }


    logger.error("Fix Synthesizer Agent failed", { err });
    errorRecord.status = "ai_failed_internal";
    await errorRecord.save();
  }
};
