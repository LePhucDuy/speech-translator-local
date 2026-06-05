import type { AppStatus } from "../types/transcript";

const styles: Record<AppStatus, string> = {
  idle: "bg-slate-100 text-slate-700 ring-slate-200",
  recording: "bg-rose-50 text-rose-700 ring-rose-200",
  processing: "bg-amber-50 text-amber-800 ring-amber-200",
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  error: "bg-red-50 text-red-700 ring-red-200",
};

export function StatusBadge({ status }: { status: AppStatus }) {
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${styles[status]}`}>{status}</span>;
}
