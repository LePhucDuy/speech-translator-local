const WS_BASE = import.meta.env.VITE_WS_BASE ?? "ws://127.0.0.1:18300";

export function createTranscriptionSocket(): WebSocket {
  return new WebSocket(`${WS_BASE}/ws/transcribe`);
}
