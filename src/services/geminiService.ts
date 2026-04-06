import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function checkDrugInteractions(medicines: string[]): Promise<string | null> {
  if (medicines.length < 2) return null;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `As a clinical pharmacist, check for potential drug-drug interactions between the following medicines: ${medicines.join(", ")}. Provide a concise warning if any significant interactions exist, or say "No significant interactions found."`,
    });

    const text = response.text;
    if (text && !text.includes("No significant interactions found")) {
      return text;
    }
    return null;
  } catch (error) {
    console.error("Gemini Interaction Check Error:", error);
    return null;
  }
}
