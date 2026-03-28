import OpenAI from "openai";
import { NonRetriableAIError, RetriableAIError } from "./errors.ts";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!
});

export async function callOpenAI(systemPrompt: string, userPrompt: string) {
  try {
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.2,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      response_format: { type: "json_object" }
    });

    return response.choices[0].message.content!;
  } catch (err: any) {
    const status = err?.status || err?.response?.status;

    if (status === 429) {
      throw new NonRetriableAIError("OpenAI quota exceeded (429)");
    }

    throw new RetriableAIError(
      `OpenAI request failed: ${err?.message || err}`
    );
  }
}
