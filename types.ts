export enum Language {
  English = "English",
  Spanish = "Spanish",
  Chinese = "Chinese (Mandarin)",
  Hindi = "Hindi",
  Arabic = "Arabic",
  Portuguese = "Portuguese",
  Bengali = "Bengali",
  Russian = "Russian",
  Japanese = "Japanese",
  French = "French"
}

export enum Setting {
  DailyLife = "Day-to-Day Life",
  Professional = "Professional/Work",
  Travel = "Travel",
  Social = "Pub & Social",
  Sports = "Sports/Footy",
  Romance = "Dating"
}

export interface DictionaryEntry {
  id: string;
  term: string;
  sourceLang: Language; // The user's native language
  setting: Setting;
  definition: string; // Definition in native language
  examples: {
    sentence: string; // Aussie English
    translation: string; // Native Language
  }[];
  usageNote: string; // In native language
  imageUrl?: string;
  createdAt: number;
}

export interface StoryResponse {
  title: string;
  content: string;
}

export interface DictionaryResponse {
  definition: string;
  examples: {
    sentence: string;
    translation: string;
  }[];
  usageNote: string;
}