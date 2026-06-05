type Props = {
  active: boolean;
  levels: number[];
};

export function AudioWaveform({ active, levels }: Props) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-950 px-3 py-3">
      <div className="flex h-20 items-center gap-1" aria-label="Microphone audio waveform">
        {levels.map((level, index) => {
          const height = active ? Math.max(8, Math.round(level * 72)) : 8;
          return (
            <div
              key={index}
              className="w-full rounded-full bg-cyan-300 transition-[height,background-color] duration-75"
              style={{
                height,
                opacity: active ? 0.45 + level * 0.55 : 0.25,
              }}
            />
          );
        })}
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
        <span>{active ? "Receiving microphone audio" : "Waveform idle"}</span>
        <span>{active ? "live" : "standby"}</span>
      </div>
    </div>
  );
}
