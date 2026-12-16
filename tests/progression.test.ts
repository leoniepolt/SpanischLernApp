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
import { LEVELS } from '../src/data/curriculum';
import type { UserState } from '../src/types/curriculum';
import {
  addDaysToDateKey,
  evaluateExam,
  getEffectiveStreak,
  getLevelProgress,
  isExamUnlocked,
  isLevelUnlocked,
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

console.log('ALL PROGRESSION & MATCHING TESTS PASSED!');
