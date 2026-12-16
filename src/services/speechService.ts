import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

let cachedSpanishVoice: SpeechSynthesisVoice | null = null;
let activeWebUtterance: SpeechSynthesisUtterance | null = null;
let voicesListenerAttached = false;

function selectBestSpanishVoice(): SpeechSynthesisVoice | null {
  if (
    Platform.OS !== 'web' ||
    typeof window === 'undefined' ||
    !('speechSynthesis' in window)
  ) {
    return null;
  }

  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) {
    return null;
  }

  const esEsVoices = voices.filter((v) =>
    v.lang.toLowerCase().replace('_', '-').startsWith('es-es')
  );
  const preferredNames = ['mónica', 'monica', 'jorge', 'helena', 'marisol', 'diego', 'luciana'];

  for (const name of preferredNames) {
    const match = esEsVoices.find((v) =>
      v.name.toLowerCase().includes(name)
    );
    if (match) return match;
  }

  if (esEsVoices.length > 0) {
    return esEsVoices[0];
  }

  return (
    voices.find((v) => v.lang.toLowerCase().startsWith('es')) ?? null
  );
}

function ensureWebVoicesLoaded(): void {
  if (
    Platform.OS !== 'web' ||
    typeof window === 'undefined' ||
    !('speechSynthesis' in window)
  ) {
    return;
  }

  if (!cachedSpanishVoice) {
    cachedSpanishVoice = selectBestSpanishVoice();
  }

  if (!voicesListenerAttached && 'addEventListener' in window.speechSynthesis) {
    voicesListenerAttached = true;
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      cachedSpanishVoice = selectBestSpanishVoice();
    });
  }
}

/**
 * On iOS Safari / PWA, speechSynthesis must be triggered synchronously from a user tap.
 * Auto-speaking on mount wedges Safari's audio queue.
 */
export function shouldAutoSpeakOnMount(): boolean {
  return Platform.OS !== 'web';
}

/**
 * Speaks European Spanish (Castellano, es-ES).
 * Uses direct synchronous Web SpeechSynthesis on web/iOS Safari so tap gestures work reliably.
 */
export function speakSpanish(text: string, slow = false): void {
  if (!text.trim()) return;

  if (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    'speechSynthesis' in window
  ) {
    try {
      ensureWebVoicesLoaded();
      const synth = window.speechSynthesis;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'es-ES';
      utterance.rate = slow ? 0.72 : 0.94;
      utterance.pitch = 1.0;

      const voice = cachedSpanishVoice ?? selectBestSpanishVoice();
      if (voice) {
        cachedSpanishVoice = voice;
        utterance.voice = voice;
      }

      // Keep module reference alive so iOS Safari GC does not drop the utterance mid-sentence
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
  if (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    'speechSynthesis' in window
  ) {
    try {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) {
        synth.cancel();
      }
      activeWebUtterance = null;
    } catch {
      // Ignore
    }
    return;
  }

  try {
    Speech.stop();
  } catch {
    // Ignore
  }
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
  onError: (message: string, shouldFocusFallback?: boolean) => void;
  onEnd: () => void;
}

export function startSpanishListening(callbacks: ListeningCallbacks): boolean {
  const Ctor = getWebSpeechRecognitionConstructor();
  if (!Ctor) {
    callbacks.onError(
      'Live-Mikrofon wird hier nicht direkt unterstützt. Tippe unten ins Feld und nutze die iPhone-Diktierfunktion (🎙️ auf der Tastatur).',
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

    recognition.onresult = (event: any) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0]?.transcript ?? '';
      }
      callbacks.onTranscript(transcript.trim());
    };

    recognition.onerror = (event: any) => {
      const code: string = event?.error ?? '';
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        callbacks.onError(
          'iPhone Safari/Home-Screen blockiert Live-Spracherkennung. Tippe ins Textfeld und nutze 🎙️ auf der iPhone-Tastatur!',
          true
        );
      } else if (code === 'no-speech') {
        callbacks.onError('Nichts gehört – sprich bitte etwas näher ans Mikrofon.', false);
      } else if (code === 'audio-capture') {
        callbacks.onError('Kein Mikrofon gefunden.', true);
      } else {
        callbacks.onError(
          'Spracherkennung gerade nicht verfügbar. Nutze 🎙️ auf der iPhone-Tastatur.',
          true
        );
      }
    };

    recognition.onend = () => {
      activeWebRecognition = null;
      callbacks.onEnd();
    };

    activeWebRecognition = recognition;
    recognition.start();
    return true;
  } catch {
    callbacks.onError(
      'Mikrofonzugriff fehlgeschlagen. Nutze 🎙️ auf der iPhone-Tastatur.',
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
