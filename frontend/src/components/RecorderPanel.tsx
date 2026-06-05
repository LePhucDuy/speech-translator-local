import { useCallback, useEffect, useMemo, useState } from "react";

import { useRecorder } from "../hooks/useRecorder";
import { useTranscriptionSocket } from "../hooks/useTranscriptionSocket";
import type { TranscriptResponse, TranscriptSegment } from "../types/transcript";
import { AudioWaveform } from "./AudioWaveform";
import { LanguageSelector } from "./LanguageSelector";

type Props = {
  onStatus: (status: "idle" | "recording" | "processing" | "completed" | "error") => void;
  onResult: (result: TranscriptResponse) => void;
  onError: (message: string | null) => void;
};

export function RecorderPanel({ onStatus, onResult, onError }: Props) {
  const [sourceLanguage, setSourceLanguage] = useState("vi");
  const [targetLanguage, setTargetLanguage] = useState("en");
  const [micGain, setMicGain] = useState(4);
  const [noiseFilter, setNoiseFilter] = useState(true);
  const [noiseGateThreshold, setNoiseGateThreshold] = useState(0.015);
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);

  const handleFinal = useCallback((segment: TranscriptSegment) => {
    setSegments((current) => [...current, segment]);
  }, []);

  const socket = useTranscriptionSocket(handleFinal);
  const recorder = useRecorder(socket.sendAudioChunk, { gain: micGain, noiseFilter, noiseGateThreshold });

  const elapsedLabel = useMemo(() => {
    const minutes = Math.floor(recorder.elapsed / 60)
      .toString()
      .padStart(2, "0");
    const seconds = (recorder.elapsed % 60).toString().padStart(2, "0");
    return `${minutes}:${seconds}`;
  }, [recorder.elapsed]);

  const start = async () => {
    setSegments([]);
    onError(null);
    onStatus("recording");
    socket.connect(sourceLanguage, targetLanguage);
    await recorder.start();
  };

  const stop = () => {
    recorder.stop();
    socket.stop();
    onStatus("processing");
  };

  useEffect(() => {
    if (recorder.state !== "recording" || !socket.partial.trim()) return;
    onResult({
      id: "live",
      status: "processing",
      source_language: sourceLanguage,
      target_language: targetLanguage,
      duration: recorder.elapsed,
      segments: [
        {
          start: 0,
          end: recorder.elapsed,
          text: socket.partial,
          translation: null,
        },
      ],
      full_text: socket.partial,
      full_translation: "",
    });
  }, [onResult, recorder.elapsed, recorder.state, socket.partial, sourceLanguage, targetLanguage]);

  useEffect(() => {
    if (!socket.sessionId || segments.length === 0) return;
    const fullText = segments.map((segment) => segment.text).join(" ");
    const fullTranslation = segments.map((segment) => segment.translation ?? "").join(" ");
    onResult({
      id: socket.sessionId,
      status: "completed",
      source_language: sourceLanguage,
      target_language: targetLanguage,
      duration: segments[segments.length - 1]?.end ?? 0,
      segments,
      full_text: fullText,
      full_translation: fullTranslation,
    });
    onStatus("completed");
  }, [onResult, onStatus, segments, socket.sessionId, sourceLanguage, targetLanguage]);

  useEffect(() => {
    if (recorder.error || socket.error) onError(recorder.error ?? socket.error);
  }, [onError, recorder.error, socket.error]);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-slate-950">Microphone</h2>
        <p className="mt-1 text-sm text-slate-500">Records chunks in the browser and updates partial text while recording.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <LanguageSelector label="Source" value={sourceLanguage} onChange={setSourceLanguage} allowAuto />
        <LanguageSelector label="Target" value={targetLanguage} onChange={setTargetLanguage} />
      </div>
      <label className="grid gap-2 text-sm font-medium text-slate-700">
        <span className="flex items-center justify-between gap-3">
          <span>Mic gain</span>
          <span className="font-mono text-xs text-slate-500">{micGain.toFixed(1)}x</span>
        </span>
        <input
          className="accent-teal-700"
          type="range"
          min="1"
          max="5"
          step="0.1"
          value={micGain}
          disabled={recorder.state === "recording"}
          onChange={(event) => setMicGain(Number(event.target.value))}
        />
      </label>
      <div className="space-y-3 rounded-md border border-slate-200 bg-slate-50 p-3">
        <label className="flex items-center justify-between gap-3 text-sm font-medium text-slate-700">
          <span>Noise filter</span>
          <input
            className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            type="checkbox"
            checked={noiseFilter}
            disabled={recorder.state === "recording"}
            onChange={(event) => setNoiseFilter(event.target.checked)}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium text-slate-700">
          <span className="flex items-center justify-between gap-3">
            <span>Noise gate</span>
            <span className="font-mono text-xs text-slate-500">{noiseGateThreshold.toFixed(3)}</span>
          </span>
          <input
            className="accent-teal-700"
            type="range"
            min="0.005"
            max="0.08"
            step="0.005"
            value={noiseGateThreshold}
            disabled={!noiseFilter || recorder.state === "recording"}
            onChange={(event) => setNoiseGateThreshold(Number(event.target.value))}
          />
        </label>
      </div>
      <div className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-3">
        <div>
          <div className="text-sm font-semibold text-slate-900">{elapsedLabel}</div>
          <div className="text-xs text-slate-500">Socket: {socket.state}</div>
        </div>
        <div className="flex gap-2">
          <button
            className="h-10 rounded-md bg-slate-900 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            disabled={recorder.state === "recording"}
            onClick={start}
          >
            Start
          </button>
          <button
            className="h-10 rounded-md bg-rose-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            disabled={recorder.state !== "recording"}
            onClick={stop}
          >
            Stop
          </button>
        </div>
      </div>
      <AudioWaveform active={recorder.state === "recording"} levels={recorder.levels} />
      {recorder.recordingUrl ? (
        <div className="space-y-2 rounded-md border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-slate-900">Recorded audio</span>
            <a
              className="rounded-md border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              href={recorder.recordingUrl}
              download={`microphone-recording.${recorder.recordingMimeType.includes("webm") ? "webm" : "audio"}`}
            >
              Download
            </a>
          </div>
          <audio className="w-full" controls src={recorder.recordingUrl} />
        </div>
      ) : null}
      {socket.partial ? <div className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">{socket.partial}</div> : null}
    </section>
  );
}
