import { useCallback, useEffect, useRef, useState } from "react";

type RecorderState = "idle" | "recording" | "error";
type AudioWindow = Window &
  typeof globalThis & {
    webkitAudioContext?: typeof AudioContext;
  };
const WAVEFORM_BARS = 48;

type RecorderOptions = {
  gain: number;
  noiseFilter: boolean;
  noiseGateThreshold: number;
};

export function useRecorder(onChunk: (chunk: Blob) => void, options: RecorderOptions) {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const inputStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const compressorRef = useRef<DynamicsCompressorNode | null>(null);
  const highpassRef = useRef<BiquadFilterNode | null>(null);
  const lowpassRef = useRef<BiquadFilterNode | null>(null);
  const gateRef = useRef<ScriptProcessorNode | null>(null);
  const animationRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordingUrlRef = useRef<string | null>(null);
  const startedAtRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const [state, setState] = useState<RecorderState>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [levels, setLevels] = useState<number[]>(Array(WAVEFORM_BARS).fill(0));
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const [recordingMimeType, setRecordingMimeType] = useState("audio/webm");
  const [error, setError] = useState<string | null>(null);

  const stopTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopWaveform = () => {
    if (animationRef.current !== null) {
      window.cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    analyserRef.current = null;
    gainNodeRef.current = null;
    compressorRef.current = null;
    highpassRef.current = null;
    lowpassRef.current = null;
    gateRef.current = null;
    void audioContextRef.current?.close();
    audioContextRef.current = null;
    setLevels(Array(WAVEFORM_BARS).fill(0));
  };

  const createProcessedAudioStream = (stream: MediaStream): MediaStream => {
    const audioWindow = window as AudioWindow;
    const AudioContextClass = audioWindow.AudioContext || audioWindow.webkitAudioContext;
    if (!AudioContextClass) return stream;

    const audioContext = new AudioContextClass();
    const source = audioContext.createMediaStreamSource(stream);
    const highpass = audioContext.createBiquadFilter();
    const lowpass = audioContext.createBiquadFilter();
    const gainNode = audioContext.createGain();
    const gate = audioContext.createScriptProcessor(1024, 1, 1);
    const compressor = audioContext.createDynamicsCompressor();
    const analyser = audioContext.createAnalyser();
    const destination = audioContext.createMediaStreamDestination();

    highpass.type = "highpass";
    highpass.frequency.value = 90;
    highpass.Q.value = 0.7;
    lowpass.type = "lowpass";
    lowpass.frequency.value = 7200;
    lowpass.Q.value = 0.7;
    gainNode.gain.value = options.gain;
    gate.onaudioprocess = (event) => {
      const input = event.inputBuffer.getChannelData(0);
      const output = event.outputBuffer.getChannelData(0);
      if (!options.noiseFilter) {
        output.set(input);
        return;
      }

      let sum = 0;
      for (let index = 0; index < input.length; index += 1) sum += input[index] * input[index];
      const rms = Math.sqrt(sum / input.length);
      const attenuation = rms < options.noiseGateThreshold ? 0.18 : 1;
      for (let index = 0; index < input.length; index += 1) output[index] = input[index] * attenuation;
    };
    compressor.threshold.value = -24;
    compressor.knee.value = 24;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.006;
    compressor.release.value = 0.22;
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.78;
    source.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(gainNode);
    gainNode.connect(gate);
    gate.connect(compressor);
    compressor.connect(analyser);
    analyser.connect(destination);

    audioContextRef.current = audioContext;
    analyserRef.current = analyser;
    gainNodeRef.current = gainNode;
    compressorRef.current = compressor;
    highpassRef.current = highpass;
    lowpassRef.current = lowpass;
    gateRef.current = gate;

    const data = new Uint8Array(analyser.fftSize);
    const tick = () => {
      analyser.getByteTimeDomainData(data);
      const bucketSize = Math.max(1, Math.floor(data.length / WAVEFORM_BARS));
      const nextLevels = Array.from({ length: WAVEFORM_BARS }, (_, index) => {
        const start = index * bucketSize;
        const end = Math.min(data.length, start + bucketSize);
        let sum = 0;
        for (let cursor = start; cursor < end; cursor += 1) {
          const centered = (data[cursor] - 128) / 128;
          sum += centered * centered;
        }
        return Math.min(1, Math.sqrt(sum / Math.max(1, end - start)) * 4);
      });
      setLevels(nextLevels);
      animationRef.current = window.requestAnimationFrame(tick);
    };
    tick();
    return destination.stream;
  };

  useEffect(() => {
    if (gainNodeRef.current) gainNodeRef.current.gain.value = options.gain;
  }, [options.gain]);

  const start = useCallback(async () => {
    setError(null);
    if (recordingUrlRef.current) {
      URL.revokeObjectURL(recordingUrlRef.current);
      recordingUrlRef.current = null;
    }
    chunksRef.current = [];
    setRecordingUrl(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 48000,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: true,
        },
      });
      inputStreamRef.current = stream;
      const processedStream = createProcessedAudioStream(stream);
      streamRef.current = processedStream;
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const recorder = new MediaRecorder(processedStream, { mimeType });
      setRecordingMimeType(mimeType);
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
          onChunk(event.data);
        }
      };
      recorder.onstop = () => {
        if (chunksRef.current.length === 0) return;
        const recording = new Blob(chunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(recording);
        recordingUrlRef.current = url;
        setRecordingUrl(url);
      };
      recorder.start(1000);
      mediaRecorderRef.current = recorder;
      startedAtRef.current = Date.now();
      setElapsed(0);
      setState("recording");
      timerRef.current = window.setInterval(() => {
        setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000));
      }, 250);
    } catch (err) {
      setState("error");
      setError(err instanceof Error ? err.message : "Could not start microphone");
    }
  }, [onChunk, options.gain, options.noiseFilter, options.noiseGateThreshold]);

  const stop = useCallback(() => {
    mediaRecorderRef.current?.stop();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    inputStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaRecorderRef.current = null;
    streamRef.current = null;
    inputStreamRef.current = null;
    stopTimer();
    stopWaveform();
    setState("idle");
  }, []);

  useEffect(() => {
    return () => {
      if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
    };
  }, []);

  return { state, elapsed, levels, recordingUrl, recordingMimeType, error, start, stop };
}
