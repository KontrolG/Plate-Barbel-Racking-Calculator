import { GoogleGenAI } from "@google/genai";
import { Message } from "../types";

export const askGemini = async (
  newMessage: string,
  history: Message[],
  isThinkingMode: boolean,
): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const model = isThinkingMode ? "gemini-2.5-pro" : "gemini-2.5-flash";

  const contents = [
    ...history.map((msg) => ({
      role: msg.role,
      parts: [{ text: msg.content }],
    })),
    { role: "user", parts: [{ text: newMessage }] },
  ];

  // The API expects user/model/user/model... so filter out consecutive messages from same role if any
  // FIX: The type cast for the initial value of reduce was incorrect. It should be an array of objects.
  const filteredContents = contents.reduce(
    (acc, current) => {
      if (acc.length === 0 || acc[acc.length - 1].role !== current.role) {
        acc.push(current);
      } else {
        // merge consecutive contents
        acc[acc.length - 1].parts[0].text += `\n${current.parts[0].text}`;
      }
      return acc;
    },
    [] as { role: string; parts: { text: string }[] }[],
  );

  try {
    // FIX: Restructured config to correctly place systemInstruction and conditionally add thinkingConfig inside the config object.
    const config: {
      systemInstruction: string;
      thinkingConfig?: { thinkingBudget: number };
    } = {
      systemInstruction:
        "You are a helpful and knowledgeable fitness assistant. Provide clear, concise, and safe advice. You are embedded in a barbell plate calculator app.",
    };

    if (isThinkingMode) {
      config.thinkingConfig = { thinkingBudget: 32768 };
    }

    const response = await ai.models.generateContent({
      model: model,
      contents: filteredContents,
      config: config,
    });

    return response.text;
  } catch (error) {
    console.error("Gemini API call failed:", error);
    return "Sorry, I encountered an error. Please try again.";
  }
};
