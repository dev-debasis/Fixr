import { connectDB } from "../../db/index.js";
import { ErrorModel } from "../../models/error.model.js";

export const config = {
  name: "errorsListAPI",
  type: "api",
  method: "GET",
  path: "/api/v1/errors",
  description: "List all ingested errors",
  emits: []
};

export const handler = async (req, { logger }) => {
  try {
    await connectDB();

    const errors = await ErrorModel.find(
      {},
      {
        errorId: 1,
        service: 1,
        classification: 1,
        status: 1,
        confidence: 1,
        createdAt: 1
      }
    )
      .sort({ createdAt: -1 })
      .lean();

    return {
      status: 200,
      body: errors
    };
  } catch (err) {
    logger.error("Failed to list errors", err);
    return {
      status: 500,
      body: { message: "Failed to fetch errors" }
    };
  }
};
