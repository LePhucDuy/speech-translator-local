import { useState } from "react";

import { transcribeFile } from "../api/httpClient";
import type { TranscriptResponse } from "../types/transcript";
import { LanguageSelector } from "./LanguageSelector";

type Props = {
  onStatus: (status: "idle" | "processing" | "completed" | "error") => void;
  onResult: (result: TranscriptResponse) => void;
  onError: (message: string | null) => void;
};

export function UploadPanel({ onStatus, onResult, onError }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [sourceLanguage, setSourceLanguage] = useState("vi");
  const [targetLanguage, setTargetLanguage] = useState("en");
  const [translate, setTranslate] = useState(true);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!file) {
      onError("Choose an audio file first.");
      onStatus("error");
      return;
    }
    setLoading(true);
    onError(null);
    onStatus("processing");
    try {
      const result = await transcribeFile({ file, sourceLanguage, targetLanguage, translate });
      onResult(result);
      onStatus("completed");
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not transcribe file");
      onStatus("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="space-y-4 border-b border-slate-200 pb-6">
      <div>
        <h2 className="text-base font-semibold text-slate-950">File upload</h2>
        <p className="mt-1 text-sm text-slate-500">WebM, WAV, MP3, M4A, FLAC, OGG and common audio containers.</p>
      </div>
      <input
        className="block w-full rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
        type="file"
        accept="audio/*,video/mp4"
        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <LanguageSelector label="Source" value={sourceLanguage} onChange={setSourceLanguage} allowAuto />
        <LanguageSelector label="Target" value={targetLanguage} onChange={setTargetLanguage} />
      </div>
      <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
        <input
          className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
          type="checkbox"
          checked={translate}
          onChange={(event) => setTranslate(event.target.checked)}
        />
        Translate after transcription
      </label>
      <button
        className="inline-flex h-10 w-full items-center justify-center rounded-md bg-teal-700 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        disabled={loading}
        onClick={submit}
      >
        {loading ? "Processing..." : "Transcribe file"}
      </button>
    </section>
  );
}
