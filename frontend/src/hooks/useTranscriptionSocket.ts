import { useCallback, useRef, useState } from "react";

import { createTranscriptionSocket } from "../api/websocketClient";
import type { TranscriptSegment } from "../types/transcript";

type SocketState = "idle" | "connecting" | "open" | "closed" | "error";

export function useTranscriptionSocket(onFinal: (segment: TranscriptSegment) => void) {
  const socketRef = useRef<WebSocket | null>(null);
  const pendingChunksRef = useRef<Blob[]>([]);
  const [state, setState] = useState<SocketState>("idle");
  const [partial, setPartial] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const connect = useCallback(
    (sourceLanguage: string, targetLanguage: string) => {
      setState("connecting");
      setError(null);
      setPartial("");
      setSessionId(null);
      pendingChunksRef.current = [];
      const socket = createTranscriptionSocket();
      socket.binaryType = "arraybuffer";
      socket.onopen = () => {
        setState("open");
        socket.send(
          JSON.stringify({
            type: "start",
            source_language: sourceLanguage,
            target_language: targetLanguage,
            sample_rate: 16000,
          }),
        );
        for (const chunk of pendingChunksRef.current) socket.send(chunk);
        pendingChunksRef.current = [];
      };
      socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === "partial") setPartial(data.text ?? "");
        if (data.type === "final") {
          onFinal({
            start: data.start,
            end: data.end,
            text: data.text,
            translation: data.translation,
          });
        }
        if (data.type === "done") {
          setSessionId(data.session_id);
          setState("closed");
          socket.close();
        }
        if (data.type === "error") {
          setError(data.message ?? "WebSocket error");
          setState("error");
        }
      };
      socket.onerror = () => {
        setError("WebSocket connection failed");
        setState("error");
      };
      socket.onclose = () => setState((current) => (current === "error" ? "error" : "closed"));
      socketRef.current = socket;
    },
    [onFinal],
  );

  const sendAudioChunk = useCallback((blob: Blob) => {
    const socket = socketRef.current;
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(blob);
      return;
    }
    pendingChunksRef.current.push(blob);
  }, []);

  const stop = useCallback(() => {
    const socket = socketRef.current;
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "stop" }));
  }, []);

  return { state, partial, sessionId, error, connect, sendAudioChunk, stop };
}
