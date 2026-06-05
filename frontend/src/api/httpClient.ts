import type { TranscriptResponse } from "../types/transcript";

const API_BASE = import.meta.env.VITE_API_BASE ?? "http://127.0.0.1:18300";

export async function transcribeFile(input: {
  file: File;
  sourceLanguage: string;
  targetLanguage: string;
  translate: boolean;
}): Promise<TranscriptResponse> {
  const body = new FormData();
  body.append("file", input.file);
  body.append("source_language", input.sourceLanguage);
  body.append("target_language", input.targetLanguage);
  body.append("translate", String(input.translate));

  const response = await fetch(`${API_BASE}/api/transcribe-file`, {
    method: "POST",
    body,
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    throw new Error(detail.detail ?? `Upload failed with ${response.status}`);
  }
  return response.json();
}

export function downloadUrl(id: string, type: "txt" | "json"): string {
  return `${API_BASE}/api/history/${id}/download.${type}`;
}
