import { GoogleGenAI } from "@google/genai";

// We initialize the client outside the function to reuse the instance
// Ideally, process.env.API_KEY is available.
const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Simple backoff state to prevent spamming the API when quota is hit
let isRateLimited = false;
let rateLimitResetTime = 0;

export const generatePlantThought = async (score: number, level: number): Promise<string> => {
  if (!apiKey) {
    return "I need an API key to think complex thoughts... but this dirt is tasty!";
  }

  // If we are currently rate limited, check if the cool-down period is over
  if (isRateLimited) {
    if (Date.now() < rateLimitResetTime) {
      return "Photosynthesizing... (Quietly)";
    }
    // Cool-down over, try again
    isRateLimited = false;
  }

  try {
    const model = 'gemini-2.5-flash';
    
    // Construct a prompt based on game state
    const prompt = `
      You are a sentient potted plant in a game. 
      You just caught some soil and are growing.
      Current Size Level: ${level} (1 is small sprout, 10 is giant tree).
      Total Soil Eaten: ${score}.
      
      Generate a very short, internal monologue/thought (max 12 words).
      Be cute, slightly weird, or philosophical about dirt and photosynthesis.
      Do not use hashtags. First person perspective.
    `;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        maxOutputTokens: 30,
        temperature: 1.2, // High temperature for creativity
      }
    });

    return response.text?.trim() || "Mmm... soil...";
  } catch (error: any) {
    // Check for Rate Limit (429) or Quota Exceeded errors
    const isQuotaError = 
      error?.status === 429 || 
      error?.code === 429 || 
      (error?.message && (error.message.includes('429') || error.message.includes('quota') || error.message.includes('exhausted')));

    if (isQuotaError) {
      console.warn("Gemini Rate Limit hit. Backing off for 60 seconds.");
      isRateLimited = true;
      rateLimitResetTime = Date.now() + 60000; // 1 minute backoff
      return "Thinking too hard... need sun...";
    }

    console.error("Gemini failed to generate thought:", error);
    return "Mmm... tasty dirt..."; // Fallback
  }
};