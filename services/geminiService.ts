// services/geminiService.ts

const GEMINI_API_KEY =
  process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? "";

const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

export interface ChatMessage {
  id: string;
  text: string;
  sender: "user" | "ai";
  timestamp: Date;
}

interface GeminiErrorResponse {
  error?: {
    message?: string;
  };
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

/**
 * Converts chat messages into Gemini API format.
 */
const formatHistoryForGemini = (
  history: ChatMessage[],
  newMessage: string
) => {
  const contents = history.map((msg) => ({
    role: msg.sender === "user" ? "user" : "model",
    parts: [{ text: msg.text }],
  }));

  contents.push({
    role: "user",
    parts: [{ text: newMessage }],
  });

  return { contents };
};

/**
 * Sends a message to Gemini API.
 */
export const sendMessageToGemini = async (
  history: ChatMessage[],
  message: string
): Promise<string> => {
  if (!GEMINI_API_KEY) {
    throw new Error(
      "Gemini API key is missing. Add EXPO_PUBLIC_GEMINI_API_KEY to your .env file."
    );
  }

  if (!message.trim()) {
    throw new Error("Message cannot be empty.");
  }

  try {
    const payload = formatHistoryForGemini(
      history,
      message.trim()
    );

    const response = await fetch(GEMINI_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": GEMINI_API_KEY,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData =
        (await response.json().catch(() => ({}))) as GeminiErrorResponse;

      console.error(
        "Gemini API error:",
        errorData
      );

      throw new Error(
        errorData.error?.message ??
          `Gemini request failed with status ${response.status}`
      );
    }

    const data = (await response.json()) as GeminiResponse;

    const responseText =
      data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!responseText) {
      throw new Error(
        "Gemini returned an unexpected response."
      );
    }

    return responseText;
  } catch (error) {
    console.error(
      "Error communicating with Gemini:",
      error
    );

    throw error;
  }
};