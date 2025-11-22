import { GoogleGenAI, Type, Modality } from "@google/genai";
import { DictionaryResponse, Language, Setting, StoryResponse } from "../types";
import { decodeBase64, decodeAudioData } from "./audioUtils";

const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API Key not found");
  return new GoogleGenAI({ apiKey });
};

// --- Text Generation ---

export const lookupDefinition = async (
  term: string,
  nativeLang: Language,
  setting: Setting
): Promise<DictionaryResponse> => {
  const ai = getAiClient();
  
  const prompt = `
    You are an expert in Australian Slang ("Strine").
    Define the Aussie slang term/phrase "${term}" for a native speaker of ${nativeLang}.
    
    Context/Setting: ${setting}.
    
    1. Definition: Provide a natural definition in ${nativeLang}.
    2. Examples: Provide 2 sentences using the slang in Australian English, followed by a translation in ${nativeLang}.
    3. Usage Note: Provide a "usageNote" in ${nativeLang}. Explain the cultural nuance, tone (friendly, aggressive, joking), or related confusion. 
       CRITICAL: The usage note must be fun, lively, and casual. Talk like a mate, not a textbook. Be concise. No filler greetings.

    Output JSON matching the schema.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          definition: { type: Type.STRING },
          examples: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                sentence: { type: Type.STRING },
                translation: { type: Type.STRING },
              }
            }
          },
          usageNote: { type: Type.STRING },
        }
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No definition generated");
  return JSON.parse(text) as DictionaryResponse;
};

export const generateStory = async (
  words: string[],
  nativeLang: Language
): Promise<StoryResponse> => {
  const ai = getAiClient();
  
  const prompt = `
    Write a short, funny story in Australian English using the following slang words: ${words.join(", ")}.
    The story should be coherent but entertaining.
    After the story, provide a catchy title.
    Also, ensure the specific slang words from the list are followed by their ${nativeLang} translation in parentheses to help the user learn.
    Output JSON.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          content: { type: Type.STRING, description: "The story content with translations in parentheses" },
        }
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No story generated");
  return JSON.parse(text) as StoryResponse;
}

// --- Image Generation ---

export const generateIllustration = async (term: string): Promise<string> => {
  const ai = getAiClient();
  // Focusing on Aussie context for visual
  const prompt = `A fun, vibrant, vector-art style illustration representing the Australian slang concept: "${term}". 
  If it's an abstract concept, use a literal or humorous interpretation suitable for a dictionary. 
  Minimalist, flat design, white background.`;
  
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: prompt,
    config: {
        // Nano banana models (flash-image) do not support responseMimeType/Schema
    }
  });

  // Iterate to find image part
  if (response.candidates && response.candidates[0].content.parts) {
    for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
            return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
    }
  }
  
  throw new Error("No image generated");
};

// --- Audio Generation (TTS) ---

export const generateSpeech = async (text: string): Promise<AudioBuffer> => {
  const ai = getAiClient();
  
  // We use 'Fenrir' for a slightly deeper voice that might pass better for Aussie slang,
  // although distinct accents are not fully guaranteed by the API yet, we provide the best available.
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Fenrir' }, 
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("No audio generated");

  // Decode raw PCM
  const rawBytes = decodeBase64(base64Audio);
  return await decodeAudioData(rawBytes);
};