import { connectDB } from "../../db/index.js";
import { ErrorModel } from "../../models/error.model.js";

function buildTimeline(error) {
  const timeline = [];

  if (error.createdAt) {
    timeline.push({ step: "ingested", at: error.createdAt });
  }

  if (error.status !== "ingested") {
    timeline.push({ step: "classified", at: error.updatedAt });
  }

  if (error.aiResult?.rootCause) {
    timeline.push({ step: "root_cause_identified", at: error.updatedAt });
  }

  if (error.aiResult?.fixSummary) {
    timeline.push({ step: "fix_generated", at: error.updatedAt });
  }

  if (error.status === "validated") {
    timeline.push({ step: "validated", at: error.updatedAt });
  }

  if (error.status === "resolved") {
    timeline.push({ step: "resolved", at: error.updatedAt });
  }

  return timeline;
}

export const config = {
  name: "errorDetailsAPI",
  type: "api",
  method: "GET",
  path: "/api/v1/errors/:errorId",
  description: "Get full details of a specific error",
  emits: []
};

export const handler = async (req, { logger }) => {
  try {
    await connectDB();
    const { errorId } = req.pathParams;
    if (!errorId) {
      return {
        status: 400,
        body: { message: "Missing errorId parameter" }
      };
    }

    const error = await ErrorModel.findOne({ errorId }).lean();

    if (!error) {
      return {
        status: 404,
        body: { message: "Error not found" }
      };
    }

    const ai = error.aiResult || {};

    return {
      status: 200,
      body: {
        errorId: error.errorId,
        service: error.service,
        stack: error.stack,
        classification: error.classification,
        status: error.status,

        analysis: ai.analysis,
        rootCause: ai.rootCause,
        analysisEvidence: ai.analysisEvidence,
        analysisAssumptions: ai.analysisAssumptions,

        fixSummary: ai.fixSummary,
        patch: ai.patch,
        codeExample: ai.codeExample,

        risks: ai.risks,
        edgeCases: ai.edgeCases,
        mitigations: ai.mitigations,

        confidence: ai.confidence,

        timeline: buildTimeline(error)
      }
    };
  } catch (err) {
    logger.error("Failed to fetch error details", err);
    return {
      status: 500,
      body: { message: "Failed to fetch error details" }
    };
  }
};
