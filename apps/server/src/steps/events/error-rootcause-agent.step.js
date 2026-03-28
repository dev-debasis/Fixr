import { connectDB } from "../../db/index.js";
import { ErrorModel } from "../../models/error.model.js";
import { runRootCauseAgent } from "../../../ai/agents/rootCause.agent.js";
import { NonRetriableAIError } from "../../../ai/errors.ts";

export const config = {
  name: "errorRootCauseAgent",
  type: "event",
  description: "AI agent that determines root cause of an error",
  subscribes: ["error.classified"],
  emits: ["error.rootcause.generated"]
};

export const handler = async (input, { logger, emit }) => {
  await connectDB();

  const { errorId } = input;

  if (!errorId) {
    logger.error("Missing errorId in event payload");
    return;
  }

  const errorRecord = await ErrorModel.findOne({ errorId });

  if (!errorRecord) {
    logger.error(`Error not found for ${errorId}`);
    return;
  }

  try {
    errorRecord.status = "ai_pending";
    await errorRecord.save();

    logger.info(`Running Root Cause Agent for ${errorId}`);

    const result = await runRootCauseAgent({
      service: errorRecord.service,
      classification: errorRecord.classification,
      stack: errorRecord.stack
    });

    errorRecord.aiResult.rootCause = result.rootCause;
    errorRecord.aiResult.analysisEvidence = result.evidence;
    errorRecord.aiResult.analysisAssumptions = result.assumptions;
    errorRecord.status = "root_cause_identified";

    await errorRecord.save();

    await emit({
      topic: "error.rootcause.generated",
      data: { errorId }
    });

  } catch (err) {
    if (err instanceof NonRetriableAIError) {
      logger.error(`Quota exceeded for ${errorId}`);
      errorRecord.status = "ai_failed_quota";
      await errorRecord.save();
      return;
    }

    logger.error("Root Cause Agent failed", { err });
    errorRecord.status = "ai_failed_internal";
    await errorRecord.save();
  }
};
