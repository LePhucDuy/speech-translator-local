import { useState } from "react";

import { RecorderPanel } from "./components/RecorderPanel";
import { SegmentTimeline } from "./components/SegmentTimeline";
import { StatusBadge } from "./components/StatusBadge";
import { TranscriptViewer } from "./components/TranscriptViewer";
import { UploadPanel } from "./components/UploadPanel";
import type { AppStatus, TranscriptResponse } from "./types/transcript";

export default function App() {
  const [status, setStatus] = useState<AppStatus>("idle");
  const [result, setResult] = useState<TranscriptResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <h1 className="text-xl font-bold tracking-normal text-slate-950">Speech Translator Local</h1>
            <p className="mt-1 text-sm text-slate-500">CPU-first local transcription and translation workspace.</p>
          </div>
          <StatusBadge status={status} />
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[380px_1fr] lg:px-8">
        <aside className="space-y-6 rounded-md border border-slate-200 bg-white p-5 shadow-sm">
          <UploadPanel onStatus={setStatus} onResult={setResult} onError={setError} />
          <RecorderPanel onStatus={setStatus} onResult={setResult} onError={setError} />
        </aside>

        <section className="space-y-6">
          {error ? (
            <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{error}</div>
          ) : null}
          <TranscriptViewer result={result} />
          <SegmentTimeline segments={result?.segments ?? []} />
        </section>
      </div>
    </main>
  );
}
