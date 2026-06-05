import type { TranscriptSegment } from "../types/transcript";

function seconds(value: number): string {
  return value.toFixed(2);
}

export function SegmentTimeline({ segments }: { segments: TranscriptSegment[] }) {
  return (
    <section className="rounded-md border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 px-4 py-3">
        <h2 className="text-base font-semibold text-slate-950">Timeline</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="w-24 px-4 py-3">Start</th>
              <th className="w-24 px-4 py-3">End</th>
              <th className="min-w-[260px] px-4 py-3">Text</th>
              <th className="min-w-[260px] px-4 py-3">Translation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {segments.length === 0 ? (
              <tr>
                <td className="px-4 py-5 text-slate-500" colSpan={4}>
                  No segments yet.
                </td>
              </tr>
            ) : (
              segments.map((segment, index) => (
                <tr key={`${segment.start}-${index}`}>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{seconds(segment.start)}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{seconds(segment.end)}</td>
                  <td className="px-4 py-3 text-slate-800">{segment.text}</td>
                  <td className="px-4 py-3 text-slate-800">{segment.translation}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
