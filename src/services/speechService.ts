import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import { AVAILABLE_AUDIO_HASHES } from '../data/audioHashes';
import { hashAudioText } from '../utils/audioHash';

let webAudioPlayer: HTMLAudioElement | null = null;
let activeWebUtterance: SpeechSynthesisUtterance | null = null;

function getWebBasePath(): string {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    return '';
  }
  const meta = document.querySelector('meta[name="vamos-base-path"]');
  const content = meta?.getAttribute('content') ?? '';
  return content.replace(/\/+$/, '');
}

function getOrCreateWebAudioPlayer(): HTMLAudioElement | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return null;
  }
  if (!webAudioPlayer) {
    webAudioPlayer = new Audio();
    webAudioPlayer.preload = 'auto';
  }
  return webAudioPlayer;
}

function speakWithWebSynthesisFallback(text: string, slow: boolean): void {
  if (
    Platform.OS !== 'web' ||
    typeof window === 'undefined' ||
    !('speechSynthesis' in window)
  ) {
    return;
  }

  try {
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(text);
    // Do NOT force an un-downloaded voice object on iOS; lang alone is safest.
    utterance.lang = 'es-ES';
    utterance.rate = slow ? 0.72 : 0.94;
    utterance.pitch = 1.0;

    activeWebUtterance = utterance;
    utterance.onend = () => {
      if (activeWebUtterance === utterance) {
        activeWebUtterance = null;
      }
    };
    utterance.onerror = () => {
      if (activeWebUtterance === utterance) {
        activeWebUtterance = null;
      }
    };

    if (synth.speaking || synth.pending) {
      synth.cancel();
      setTimeout(() => {
        try {
          synth.resume();
          synth.speak(utterance);
        } catch {
          // Ignore
        }
      }, 60);
    } else {
      synth.resume();
      synth.speak(utterance);
    }
  } catch {
    // Ignore web speech errors
  }
}

/**
 * On iOS Safari / PWA, audio playback must be triggered from a user tap.
 */
export function shouldAutoSpeakOnMount(): boolean {
  return Platform.OS !== 'web';
}

/**
 * Speaks European Spanish (Castellano, es-ES).
 * On web / iPhone Safari PWA, plays pre-generated real MP3 clips synchronously on tap,
 * falling back to Web SpeechSynthesis if an utterance has no MP3 clip.
 */
export function speakSpanish(text: string, slow = false): void {
  if (!text.trim()) return;

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const hash = hashAudioText(text);
    if (AVAILABLE_AUDIO_HASHES.has(hash)) {
      const player = getOrCreateWebAudioPlayer();
      if (player) {
        try {
          const basePath = getWebBasePath();
          player.pause();
          player.src = `${basePath}/audio/${hash}.mp3`;
          player.playbackRate = slow ? 0.75 : 1.0;
          if ('preservesPitch' in player) {
            (player as any).preservesPitch = true;
          }
          player.currentTime = 0;
          const playPromise = player.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {
              speakWithWebSynthesisFallback(text, slow);
            });
          }
          return;
        } catch {
          // Fall through to synthesis fallback
        }
      }
    }

    speakWithWebSynthesisFallback(text, slow);
    return;
  }

  try {
    Speech.stop();
    Speech.speak(text, {
      language: 'es-ES',
      rate: slow ? 0.68 : 0.94,
      pitch: 1.0,
    });
  } catch {
    // Ignore TTS errors on unsupported environments
  }
}

export function stopSpeaking(): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if (webAudioPlayer) {
      try {
        webAudioPlayer.pause();
        webAudioPlayer.currentTime = 0;
      } catch {
        // Ignore
      }
    }
    if ('speechSynthesis' in window) {
      try {
        const synth = window.speechSynthesis;
        if (synth.speaking || synth.pending) {
          synth.cancel();
        }
        activeWebUtterance = null;
      } catch {
        // Ignore
      }
    }
    return;
  }

  try {
    Speech.stop();
  } catch {
    // Ignore
  }
}

export function isIosStandalonePwa(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const isStandalone =
    (navigator as any).standalone === true ||
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches);
  return isIos && isStandalone;
}

type WebSpeechRecognitionInstance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

let activeWebRecognition: WebSpeechRecognitionInstance | null = null;

function getWebSpeechRecognitionConstructor(): any | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return null;
  }
  const win = window as any;
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isLiveSpeechRecognitionAvailable(): boolean {
  return Boolean(getWebSpeechRecognitionConstructor());
}

export interface ListeningCallbacks {
  onTranscript: (text: string) => void;
  onFinalTranscript?: (text: string) => void;
  onError: (message: string, shouldFocusFallback?: boolean) => void;
  onEnd: () => void;
}

export function startSpanishListening(callbacks: ListeningCallbacks): boolean {
  if (!isLiveSpeechRecognitionAvailable()) {
    callbacks.onError(
      'Auf dem iPhone nutzt du am besten „🎙️ Stimme aufnehmen & vergleichen“ oder 🎙️ auf der Tastatur.',
      true
    );
    callbacks.onEnd();
    return false;
  }

  const Ctor = getWebSpeechRecognitionConstructor();
  if (!Ctor) {
    callbacks.onError(
      'Live-Spracherkennung nicht verfügbar. Nutze „🎙️ Stimme aufnehmen & vergleichen“ oder 🎙️ auf der Tastatur.',
      true
    );
    callbacks.onEnd();
    return false;
  }

  try {
    if (activeWebRecognition) {
      activeWebRecognition.stop();
    }
    const recognition: WebSpeechRecognitionInstance = new Ctor();
    recognition.lang = 'es-ES';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    let gotTranscript = false;
    let gotError = false;
    let latestTranscript = '';

    recognition.onresult = (event: any) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0]?.transcript ?? '';
      }
      const trimmed = transcript.trim();
      if (trimmed) {
        gotTranscript = true;
        latestTranscript = trimmed;
        callbacks.onTranscript(trimmed);
      }
    };

    recognition.onerror = (event: any) => {
      gotError = true;
      const code: string = event?.error ?? '';
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        callbacks.onError(
          'Safari blockiert Live-Spracherkennung. Nutze unten „Stimme aufnehmen“ oder 🎙️ auf der iPhone-Tastatur!',
          true
        );
      } else if (code === 'no-speech') {
        callbacks.onError(
          'Nichts gehört — sprich bitte etwas lauter oder nutze „Stimme aufnehmen“.',
          false
        );
      } else if (code === 'audio-capture') {
        callbacks.onError('Kein Mikrofon gefunden.', true);
      } else {
        callbacks.onError(
          'Spracherkennung gerade nicht verfügbar. Nutze „Stimme aufnehmen“ oder 🎙️ auf der iPhone-Tastatur.',
          true
        );
      }
    };

    recognition.onend = () => {
      activeWebRecognition = null;
      if (gotTranscript && !gotError && latestTranscript) {
        callbacks.onFinalTranscript?.(latestTranscript);
      } else if (!gotTranscript && !gotError) {
        callbacks.onError(
          'Es wurde keine Sprache erkannt. Nutze 🎙️ auf deiner iPhone-Tastatur oder hinterlege deinen Gemini-Key im Profil für direktes 1-Tap-Mikrofon.',
          true
        );
      }
      callbacks.onEnd();
    };

    activeWebRecognition = recognition;
    recognition.start();
    return true;
  } catch {
    callbacks.onError(
      'Mikrofonzugriff fehlgeschlagen. Nutze „Stimme aufnehmen“ oder 🎙️ auf der iPhone-Tastatur.',
      true
    );
    callbacks.onEnd();
    return false;
  }
}

export function stopSpanishListening(): void {
  if (activeWebRecognition) {
    try {
      activeWebRecognition.stop();
    } catch {
      // Ignore
    }
    activeWebRecognition = null;
  }
}
