import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

/**
 * Speaks European Spanish (Castellano, es-ES) using expo-speech.
 */
export function speakSpanish(text: string, slow = false): void {
  if (!text.trim()) return;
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
  try {
    Speech.stop();
  } catch {
    // Ignore
  }
}

type WebSpeechRecognitionInstance = {
  lang: string;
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

/**
 * Checks whether live browser/native speech recognition can be started right now.
 * In Expo Go (without a custom Dev Build), users use iOS keyboard dictation (🎙️)
 * directly in the pronunciation input field.
 */
export function isLiveSpeechRecognitionAvailable(): boolean {
  return Boolean(getWebSpeechRecognitionConstructor());
}

export interface ListeningCallbacks {
  onTranscript: (text: string) => void;
  onError: (message: string) => void;
  onEnd: () => void;
}

export function startSpanishListening(callbacks: ListeningCallbacks): boolean {
  const Ctor = getWebSpeechRecognitionConstructor();
  if (!Ctor) {
    callbacks.onError(
      'Live-Mikrofon erfordert auf iOS einen Development Build. Tippe unten ins Feld und nutze die iPhone-Diktierfunktion (🎙️ auf der Tastatur).'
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
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: any) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0]?.transcript ?? '';
      }
      callbacks.onTranscript(transcript.trim());
    };

    recognition.onerror = () => {
      callbacks.onError('Spracherkennung konnte nicht gestartet werden.');
    };

    recognition.onend = () => {
      activeWebRecognition = null;
      callbacks.onEnd();
    };

    activeWebRecognition = recognition;
    recognition.start();
    return true;
  } catch {
    callbacks.onError('Mikrofonzugriff fehlgeschlagen.');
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
