export type AppStatus = "idle" | "recording" | "processing" | "completed" | "error";

export type TranscriptSegment = {
  start: number;
  end: number;
  text: string;
  translation?: string | null;
  language?: string | null;
  confidence?: number | null;
};

export type TranscriptResponse = {
  id: string;
  status: "completed" | "processing" | "error";
  source_language: string;
  target_language: string;
  duration: number;
  segments: TranscriptSegment[];
  full_text: string;
  full_translation: string;
};

export type LanguageCode = "auto" | "vi" | "en" | "ja" | "ko" | "zh" | "fr" | "de";

export const LANGUAGES: Array<{ code: LanguageCode; label: string }> = [
  { code: "auto", label: "Auto detect" },
  { code: "vi", label: "Vietnamese" },
  { code: "en", label: "English" },
  { code: "ja", label: "Japanese" },
  { code: "ko", label: "Korean" },
  { code: "zh", label: "Chinese" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
];
