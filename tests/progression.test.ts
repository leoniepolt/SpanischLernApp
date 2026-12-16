const assert = {
  equal<T>(actual: T, expected: T, message?: string) {
    if (actual !== expected) {
      throw new Error(
        `${message ?? 'Assertion failed'}: expected ${String(expected)}, got ${String(actual)}`
      );
    }
  },
  deepEqual<T>(actual: T, expected: T, message?: string) {
    const a = JSON.stringify(actual);
    const b = JSON.stringify(expected);
    if (a !== b) {
      throw new Error(`${message ?? 'Assertion failed'}: expected ${b}, got ${a}`);
    }
  },
};
import { AVAILABLE_AUDIO_HASHES } from '../src/data/audioHashes';
import {
  A1_MASTER_LEVEL,
  ALL_DIALOGUES,
  ALL_LESSONS,
  ALL_VOCAB,
  LEVELS,
} from '../src/data/curriculum';
import type { UserState } from '../src/types/curriculum';
import { hashAudioText } from '../src/utils/audioHash';
import { adaptExerciseForConstraints } from '../src/utils/exerciseFallback';
import {
  addDaysToDateKey,
  evaluateExam,
  FIFTEEN_MINUTES_MS,
  getEffectiveStreak,
  getLevelProgress,
  getMuteRemainingMinutes,
  isAudioTemporarilyMuted,
  isExamUnlocked,
  isLevelUnlocked,
  isSpeakingTemporarilyMuted,
  recordNewVocabAndStreak,
  scheduleSrsReview,
} from '../src/utils/progression';
import {
  checkWrittenAnswer,
  evaluatePronunciation,
} from '../src/utils/spanishMatch';

function makeBaseState(today = '2026-12-16'): UserState {
  return {
    hasOnboarded: true,
    dailyGoal: 5,
    currentStreak: 0,
    longestStreak: 0,
    lastGoalCompletedDate: null,
    completedDates: [],
    todayDate: today,
    todayNewVocabIds: [],
    totalXp: 0,
    completedLessonIds: [],
    completedDialogueIds: [],
    vocabProgress: {},
    examAttempts: [],
    unlockedBadgeIds: [],
    pronunciationSessionsCompleted: 0,
    micEnabled: true,
    preferSlowAudio: false,
    audioMutedUntil: null,
    speakingMutedUntil: null,
  };
}

// 1. Strict > 80% exam rule (80% fails, 90% passes)
{
  const eightOfTen = Array.from({ length: 10 }, (_, idx) => ({
    exerciseId: `q${idx}`,
    correct: idx < 8,
  }));
  const res80 = evaluateExam(eightOfTen);
  assert.equal(res80.scorePercent, 80);
  assert.equal(res80.passed, false, '80% exactly must fail (>80% required)');
  assert.deepEqual(res80.failedExerciseIds, ['q8', 'q9']);

  const nineOfTen = Array.from({ length: 10 }, (_, idx) => ({
    exerciseId: `q${idx}`,
    correct: idx < 9,
  }));
  const res90 = evaluateExam(nineOfTen);
  assert.equal(res90.scorePercent, 90);
  assert.equal(res90.passed, true, '90% must pass (>80% required)');
  assert.deepEqual(res90.failedExerciseIds, ['q9']);
}

// 2. Strict double mastery gate (100% completion + passed exam > 80%)
{
  let state = makeBaseState();
  assert.equal(isLevelUnlocked(1, LEVELS, state), true);
  assert.equal(isLevelUnlocked(2, LEVELS, state), false);

  // Complete all lessons of Level 1, but NOT dialogue yet
  state = {
    ...state,
    completedLessonIds: LEVELS[0].lessons.map((l) => l.id),
  };
  let p1 = getLevelProgress(LEVELS[0], state);
  assert.equal(p1.is100Percent, false);
  assert.equal(isExamUnlocked(LEVELS[0], state).unlocked, false);

  // Complete dialogue -> 100%, exam unlocks, but Level 2 STILL locked
  state = {
    ...state,
    completedDialogueIds: [LEVELS[0].dialogue!.id],
  };
  p1 = getLevelProgress(LEVELS[0], state);
  assert.equal(p1.is100Percent, true);
  assert.equal(isExamUnlocked(LEVELS[0], state).unlocked, true);
  assert.equal(isLevelUnlocked(2, LEVELS, state), false);

  // Failed exam (80%) -> triggers mandatory remediation, Level 2 stays locked
  state = {
    ...state,
    examAttempts: [
      {
        id: 'att1',
        levelId: 'a1-l1',
        date: '2026-12-16',
        scorePercent: 80,
        correctCount: 8,
        totalCount: 10,
        passed: false,
        failedExerciseIds: ['ex1_1', 'ex1_2'],
        remediationCompleted: false,
      },
    ],
  };
  const statusAfterFail = isExamUnlocked(LEVELS[0], state);
  assert.equal(statusAfterFail.needsRemediation, true);
  assert.equal(isLevelUnlocked(2, LEVELS, state), false);

  // After remediation -> retry ready; after passing 90% -> Level 2 unlocks
  state = {
    ...state,
    examAttempts: [
      { ...state.examAttempts[0], remediationCompleted: true },
      {
        id: 'att2',
        levelId: 'a1-l1',
        date: '2026-12-16',
        scorePercent: 90,
        correctCount: 9,
        totalCount: 10,
        passed: true,
        failedExerciseIds: ['ex1_1'],
        remediationCompleted: true,
      },
    ],
  };
  assert.equal(isExamUnlocked(LEVELS[0], state).needsRemediation, false);
  assert.equal(isLevelUnlocked(2, LEVELS, state), true);
}

// 3. Strict daily streak (only counts when full dailyGoal reached)
{
  let state = makeBaseState('2026-12-16');
  const step1 = recordNewVocabAndStreak(
    state,
    ['v1', 'v2', 'v3', 'v4'],
    '2026-12-16'
  );
  assert.equal(step1.goalJustCompletedToday, false);
  assert.equal(step1.nextState.currentStreak, 0);

  const step2 = recordNewVocabAndStreak(step1.nextState, ['v5'], '2026-12-16');
  assert.equal(step2.goalJustCompletedToday, true);
  assert.equal(step2.nextState.currentStreak, 1);

  // Consecutive day
  const day2 = recordNewVocabAndStreak(
    step2.nextState,
    ['v6', 'v7', 'v8', 'v9', 'v10'],
    '2026-12-17'
  );
  assert.equal(day2.nextState.currentStreak, 2);
  assert.equal(day2.nextState.longestStreak, 2);

  // Skipped a day -> effective streak resets to 0
  assert.equal(getEffectiveStreak(day2.nextState, '2026-12-19'), 0);
}

// 4. Spanish normalization & pronunciation scoring
{
  const exact = checkWrittenAnswer('¿Cómo te llamas?', ['¿Cómo te llamas?']);
  assert.equal(exact.isCorrect, true);
  assert.equal(exact.accentWarning, false);

  const missingAccent = checkWrittenAnswer('Como te llamas', ['¿Cómo te llamas?']);
  assert.equal(missingAccent.isCorrect, true);
  assert.equal(missingAccent.accentWarning, true);

  const pronGood = evaluatePronunciation(
    'Hola me llamo Lucas y soy español',
    'Hola, me llamo Lucas y soy español.'
  );
  assert.equal(pronGood.accuracyPercent, 100);
  assert.equal(pronGood.passed, true);

  const pronBad = evaluatePronunciation(
    'Hola',
    'Hola, me llamo Lucas y soy español.'
  );
  assert.equal(pronBad.passed, false);
}

// 5. SRS review intervals
{
  const p1 = scheduleSrsReview(undefined, 'v1_hola', true, '2026-12-16', 95);
  assert.equal(p1.masteryLevel, 1);
  assert.equal(p1.nextReviewDate, addDaysToDateKey('2026-12-16', 3));
  assert.equal(p1.pronunciationBest, 95);

  const p2 = scheduleSrsReview(p1, 'v1_hola', false, '2026-12-19');
  assert.equal(p2.masteryLevel, 0);
  assert.equal(p2.nextReviewDate, '2026-12-20');
}

// 6. Phase 2 Curriculum completeness (Levels 1-10 + A1 Master Exam)
{
  assert.equal(LEVELS.length, 10);
  assert.equal(LEVELS.every((l) => !l.comingSoon), true);
  assert.equal(ALL_VOCAB.length, 150);
  assert.equal(ALL_LESSONS.length, 30);
  assert.equal(ALL_DIALOGUES.length, 10);
  assert.equal(A1_MASTER_LEVEL.examQuestions.length, 15);
  assert.equal(
    LEVELS.every((l) => l.examQuestions.length === 10),
    true
  );
}

// 7. 15-minute mutes & alternative exercise replacements
{
  const now = 1_700_000_000_000;
  const mutedState: UserState = {
    ...makeBaseState(),
    audioMutedUntil: now + FIFTEEN_MINUTES_MS,
    speakingMutedUntil: now + FIFTEEN_MINUTES_MS,
  };
  assert.equal(isAudioTemporarilyMuted(mutedState, now), true);
  assert.equal(isSpeakingTemporarilyMuted(mutedState, now), true);
  assert.equal(getMuteRemainingMinutes(mutedState.audioMutedUntil, now), 15);

  const after15 = now + FIFTEEN_MINUTES_MS + 1;
  assert.equal(isAudioTemporarilyMuted(mutedState, after15), false);
  assert.equal(isSpeakingTemporarilyMuted(mutedState, after15), false);

  const listenEx = LEVELS[0].lessons[0].exercises.find((e) => e.type === 'listen')!;
  const replacedListen = adaptExerciseForConstraints(listenEx, {
    muteAudio: true,
    muteSpeaking: false,
  });
  assert.equal(replacedListen.wasReplaced, true);
  assert.equal(replacedListen.exercise.type, 'reading');

  const pronEx = LEVELS[0].lessons[0].exercises.find((e) => e.type === 'pronounce')!;
  const replacedPron = adaptExerciseForConstraints(pronEx, {
    muteAudio: false,
    muteSpeaking: true,
  });
  assert.equal(replacedPron.wasReplaced, true);
  assert.equal(replacedPron.exercise.type, 'word_bank');
  assert.equal((replacedPron.exercise.options ?? []).length >= 4, true);
}

// 8. Pre-generated es-ES audio hash coverage
{
  assert.equal(AVAILABLE_AUDIO_HASHES.size >= 250, true);
  assert.equal(
    AVAILABLE_AUDIO_HASHES.has(hashAudioText(LEVELS[0].vocab[0].exampleEs)),
    true
  );
  assert.equal(
    AVAILABLE_AUDIO_HASHES.has(hashAudioText(LEVELS[9].vocab[0].exampleEs)),
    true
  );
}

console.log('ALL PROGRESSION & MATCHING TESTS PASSED!');
