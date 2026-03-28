import { GoogleGenerativeAI } from "@google/generative-ai";
import { NonRetriableAIError, RetriableAIError } from "./errors.ts";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function callGemini(
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  try {
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json"
      }
    });

    const prompt = `
${systemPrompt}

INPUT:
${userPrompt}
    `.trim();

    const result = await model.generateContent(prompt);
    return result.response.text();

  } catch (err: any) {
    // I have seen distinct nested structure a few times in the error object so checking all
    const status =
      err?.status ||
      err?.response?.status ||
      err?.cause?.status;

    if (status === 429) {
      throw new NonRetriableAIError(
        "Gemini quota exceeded (HTTP 429)"
      );
    }

    throw new RetriableAIError(
      `Gemini call failed: ${err?.message || err}`
    );
  }
}
