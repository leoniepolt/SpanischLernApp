import type { SentenceExercise } from '../types/curriculum';
import { normalizeSpanish } from './spanishMatch';

export interface AdaptedExerciseResult {
  exercise: SentenceExercise;
  wasReplaced: boolean;
  replacementReason?: string;
}

const FALLBACK_DISTRACTORS = [
  'soy',
  'muy',
  'una',
  'está',
  'bien',
  'pero',
  'los',
  'tengo',
];

/**
 * When the learner temporarily cannot listen or speak (15-min mute),
 * swaps 'listen' -> 'reading' and 'pronounce' -> 'word_bank' so learning continues smoothly.
 */
export function adaptExerciseForConstraints(
  exercise: SentenceExercise,
  opts: { muteAudio: boolean; muteSpeaking: boolean }
): AdaptedExerciseResult {
  if (exercise.type === 'listen' && opts.muteAudio) {
    return {
      wasReplaced: true,
      replacementReason: 'Hören für 15 Min. pausiert → Leseaufgabe',
      exercise: {
        ...exercise,
        type: 'reading',
        promptDe: 'Lies den spanischen Satz und wähle die richtige Bedeutung:',
      },
    };
  }

  if (exercise.type === 'pronounce' && opts.muteSpeaking) {
    const targetSentence = exercise.sentenceEs ?? exercise.correctAnswer;
    const targetWords = targetSentence
      .replace(/[¿¡?!.]/g, '')
      .split(/\s+/)
      .map((w) => w.trim())
      .filter(Boolean);

    const normalizedTargets = new Set(
      targetWords.map((w) => normalizeSpanish(w, false))
    );
    const distractors = FALLBACK_DISTRACTORS.filter(
      (d) => !normalizedTargets.has(normalizeSpanish(d, false))
    ).slice(0, 2);

    return {
      wasReplaced: true,
      replacementReason: 'Sprechen für 15 Min. pausiert → Satzbau',
      exercise: {
        ...exercise,
        type: 'word_bank',
        promptDe: 'Setze den spanischen Satz in der richtigen Reihenfolge zusammen:',
        correctAnswer: targetSentence,
        options: [...targetWords, ...distractors],
      },
    };
  }

  return {
    wasReplaced: false,
    exercise,
  };
}
