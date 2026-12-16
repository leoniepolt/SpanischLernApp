/**
 * Helpers for normalizing Spanish sentences, checking typed/word-bank answers,
 * and evaluating spoken pronunciation word-by-word.
 */

const PUNCTUATION_REGEX = /[¿¡?!.,;:"'()«»—–-]+/g;

export function stripAccents(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC');
}

export function normalizeSpanish(input: string, preserveAccents = true): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(PUNCTUATION_REGEX, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return preserveAccents ? cleaned : stripAccents(cleaned);
}

export interface AnswerCheckResult {
  isCorrect: boolean;
  accentWarning: boolean;
}

export function checkWrittenAnswer(
  userInput: string,
  acceptedAnswers: string[]
): AnswerCheckResult {
  const userExact = normalizeSpanish(userInput, true);
  if (!userExact) {
    return { isCorrect: false, accentWarning: false };
  }

  const exactMatch = acceptedAnswers.some(
    (ans) => normalizeSpanish(ans, true) === userExact
  );
  if (exactMatch) {
    return { isCorrect: true, accentWarning: false };
  }

  const userLoose = normalizeSpanish(userInput, false);
  const looseMatch = acceptedAnswers.some(
    (ans) => normalizeSpanish(ans, false) === userLoose
  );

  if (looseMatch) {
    return { isCorrect: true, accentWarning: true };
  }

  return { isCorrect: false, accentWarning: false };
}

export interface WordMatchResult {
  word: string;
  matched: boolean;
}

export interface PronunciationEvaluation {
  accuracyPercent: number;
  passed: boolean;
  wordResults: WordMatchResult[];
}

/**
 * Evaluates spoken Spanish text against a target Castellano sentence.
 * Passes at >= 75% word accuracy so minor speech-to-text hiccups don't frustrate learners.
 */
export function evaluatePronunciation(
  spokenText: string,
  targetSentence: string
): PronunciationEvaluation {
  const targetDisplayWords = targetSentence
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const spokenWords = normalizeSpanish(spokenText, false)
    .split(' ')
    .filter(Boolean);

  if (targetDisplayWords.length === 0) {
    return { accuracyPercent: 0, passed: false, wordResults: [] };
  }

  if (spokenWords.length === 0) {
    return {
      accuracyPercent: 0,
      passed: false,
      wordResults: targetDisplayWords.map((word) => ({ word, matched: false })),
    };
  }

  const remainingSpoken = [...spokenWords];
  let matchedCount = 0;

  const wordResults: WordMatchResult[] = targetDisplayWords.map((displayWord) => {
    const targetNorm = normalizeSpanish(displayWord, false);
    if (!targetNorm) {
      return { word: displayWord, matched: true };
    }
    const idx = remainingSpoken.indexOf(targetNorm);
    if (idx !== -1) {
      remainingSpoken.splice(idx, 1);
      matchedCount += 1;
      return { word: displayWord, matched: true };
    }
    return { word: displayWord, matched: false };
  });

  const nonEmptyTargets = targetDisplayWords.filter(
    (w) => normalizeSpanish(w, false).length > 0
  ).length;

  const accuracyPercent =
    nonEmptyTargets === 0
      ? 100
      : Math.round((matchedCount / nonEmptyTargets) * 100);

  return {
    accuracyPercent,
    passed: accuracyPercent >= 75,
    wordResults,
  };
}
