import { connectDB } from "../../db/index.js";
import { ErrorModel } from "../../models/error.model.js";

export const config = {
  name: "errorConfidenceResolution",
  type: "event",
  description: "Compute confidence score and finalize error resolution",
  subscribes: ["error.validated"],
  emits: ["error.resolved"]
};

export const handler = async (input, { logger, emit }) => {
  await connectDB();

  const { errorId } = input;

  if (!errorId) {
    logger.error("Missing errorId in confidence resolution step");
    return;
  }

  const errorRecord = await ErrorModel.findOne({ errorId });

  if (!errorRecord) {
    logger.error(`Error record not found for ${errorId}`);
    return;
  }

  logger.info(`Computing confidence for ${errorId}`);

  let confidence = 0;

  if (errorRecord.aiResult.rootCause) confidence += 30;

  if (errorRecord.aiResult.fixSummary) confidence += 25;

  if (Array.isArray(errorRecord.aiResult.risks) && errorRecord.aiResult.risks.length > 0)
    confidence += 15;

  if (Array.isArray(errorRecord.aiResult.mitigations) && errorRecord.aiResult.mitigations.length > 0)
    confidence += 15;

  if (!errorRecord.status?.startsWith("ai"))
    confidence += 15;

  confidence = Math.min(confidence, 100);

  const finalStatus = confidence >= 70 ? "resolved" : "failed";

  errorRecord.aiResult.confidence = confidence;
  errorRecord.status = finalStatus;

  await errorRecord.save();

  logger.info(
    `Finalized error ${errorId} → status=${finalStatus}, confidence=${confidence}`
  );

  await emit({
    topic: "error.resolved",
    data: {
      errorId,
      status: finalStatus,
      confidence
    }
  });
};
