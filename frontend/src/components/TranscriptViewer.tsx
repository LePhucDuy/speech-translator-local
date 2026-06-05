import { downloadUrl } from "../api/httpClient";
import type { TranscriptResponse } from "../types/transcript";

type Props = {
  result: TranscriptResponse | null;
};

export function TranscriptViewer({ result }: Props) {
  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text);
  };

  const downloadBlob = (filename: string, content: string, type: string) => {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="grid min-h-[320px] gap-4 lg:grid-cols-2">
      <article className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-950">Transcript</h2>
          <button
            className="h-9 rounded-md border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-300"
            disabled={!result?.full_text}
            onClick={() => copy(result?.full_text ?? "")}
          >
            Copy
          </button>
        </div>
        <p className="whitespace-pre-wrap text-sm leading-6 text-slate-800">{result?.full_text || "No transcript yet."}</p>
      </article>
      <article className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-950">Translation</h2>
          <div className="flex gap-2">
            <button
              className="h-9 rounded-md border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-300"
              disabled={!result?.id}
              onClick={() => {
                if (result?.id) window.location.href = downloadUrl(result.id, "txt");
              }}
            >
              TXT
            </button>
            <button
              className="h-9 rounded-md border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-300"
              disabled={!result}
              onClick={() => {
                if (!result) return;
                if (result.id) {
                  window.location.href = downloadUrl(result.id, "json");
                  return;
                }
                downloadBlob("transcript.json", JSON.stringify(result, null, 2), "application/json");
              }}
            >
              JSON
            </button>
          </div>
        </div>
        <p className="whitespace-pre-wrap text-sm leading-6 text-slate-800">{result?.full_translation || "No translation yet."}</p>
      </article>
    </section>
  );
}
