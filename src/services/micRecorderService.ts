import { Platform } from 'react-native';

let activeStream: MediaStream | null = null;
let activeRecorder: MediaRecorder | null = null;
let activeAudioCtx: AudioContext | null = null;
let activeRafId: number | null = null;
let recordedChunks: Blob[] = [];
let playbackElement: HTMLAudioElement | null = null;

export function isMicRecordingSupported(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return false;
  }
  return Boolean(
    typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      typeof window.MediaRecorder !== 'undefined'
  );
}

function pickSupportedMimeType(): string | undefined {
  if (typeof window === 'undefined' || typeof window.MediaRecorder === 'undefined') {
    return undefined;
  }
  const candidates = [
    'audio/mp4',
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/aac',
  ];
  for (const mime of candidates) {
    if (
      typeof MediaRecorder.isTypeSupported === 'function' &&
      MediaRecorder.isTypeSupported(mime)
    ) {
      return mime;
    }
  }
  return undefined;
}

function cleanupResources(): void {
  if (activeRafId !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(activeRafId);
    activeRafId = null;
  }
  if (activeAudioCtx) {
    activeAudioCtx.close().catch(() => {});
    activeAudioCtx = null;
  }
  if (activeStream) {
    activeStream.getTracks().forEach((track) => track.stop());
    activeStream = null;
  }
  activeRecorder = null;
}

export async function startMicRecording(
  onLevel: (level0to100: number) => void
): Promise<{ ok: boolean; error?: string }> {
  if (!isMicRecordingSupported()) {
    return {
      ok: false,
      error: 'Mikrofon-Aufnahme wird in diesem Browser nicht unterstützt.',
    };
  }

  try {
    cancelMicRecording();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    activeStream = stream;
    recordedChunks = [];

    // Live audio volume meter
    const AudioCtx =
      window.AudioContext || (window as any).webkitAudioContext;
    if (AudioCtx) {
      try {
        const ctx: AudioContext = new AudioCtx();
        activeAudioCtx = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);

        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          if (!activeAudioCtx) return;
          analyser.getByteTimeDomainData(data);
          let sumSq = 0;
          for (let i = 0; i < data.length; i += 1) {
            const norm = (data[i] - 128) / 128;
            sumSq += norm * norm;
          }
          const rms = Math.sqrt(sumSq / data.length);
          const scaled = Math.min(100, Math.round(rms * 320));
          onLevel(scaled);
          activeRafId = requestAnimationFrame(tick);
        };
        activeRafId = requestAnimationFrame(tick);
      } catch {
        // Level meter optional; recording still works
      }
    }

    const mimeType = pickSupportedMimeType();
    const recorder = mimeType
      ? new MediaRecorder(stream, { mimeType })
      : new MediaRecorder(stream);

    recorder.ondataavailable = (ev: BlobEvent) => {
      if (ev.data && ev.data.size > 0) {
        recordedChunks.push(ev.data);
      }
    };

    activeRecorder = recorder;
    recorder.start(250);
    return { ok: true };
  } catch (err: any) {
    cleanupResources();
    const name = err?.name ?? '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return {
        ok: false,
        error:
          'Mikrofon-Zugriff wurde abgelehnt. Bitte erlaube das Mikrofon in den iPhone-/Safari-Einstellungen.',
      };
    }
    return {
      ok: false,
      error: 'Mikrofon konnte nicht gestartet werden.',
    };
  }
}

function blobToBase64(blob: Blob): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = typeof reader.result === 'string' ? reader.result : '';
        const idx = res.indexOf('base64,');
        resolve(idx !== -1 ? res.slice(idx + 7) : null);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    } catch {
      resolve(null);
    }
  });
}

export interface StopMicResult {
  audioUrl: string | null;
  audioBase64: string | null;
  mimeType: string;
}

export function stopMicRecording(): Promise<StopMicResult> {
  return new Promise((resolve) => {
    const recorder = activeRecorder;
    if (!recorder || recorder.state === 'inactive') {
      cleanupResources();
      resolve({ audioUrl: null, audioBase64: null, mimeType: 'audio/mp4' });
      return;
    }

    recorder.onstop = async () => {
      const mimeType = recorder.mimeType || 'audio/mp4';
      const blob = new Blob(recordedChunks, { type: mimeType });
      recordedChunks = [];
      cleanupResources();
      if (blob.size === 0) {
        resolve({ audioUrl: null, audioBase64: null, mimeType });
        return;
      }
      const audioBase64 = await blobToBase64(blob);
      resolve({
        audioUrl: URL.createObjectURL(blob),
        audioBase64,
        mimeType,
      });
    };

    try {
      recorder.stop();
    } catch {
      cleanupResources();
      resolve({ audioUrl: null, audioBase64: null, mimeType: 'audio/mp4' });
    }
  });
}

export function playRecordedAudio(audioUrl: string): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !audioUrl) {
    return;
  }
  try {
    if (!playbackElement) {
      playbackElement = new Audio();
    }
    playbackElement.pause();
    playbackElement.src = audioUrl;
    playbackElement.currentTime = 0;
    playbackElement.play().catch(() => {});
  } catch {
    // Ignore
  }
}

export function cancelMicRecording(): void {
  if (activeRecorder && activeRecorder.state !== 'inactive') {
    try {
      activeRecorder.onstop = null;
      activeRecorder.stop();
    } catch {
      // Ignore
    }
  }
  recordedChunks = [];
  cleanupResources();
}
