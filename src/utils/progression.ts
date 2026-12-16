import type {
  BadgeDefinition,
  ExamAttempt,
  Level,
  UserState,
  VocabProgress,
} from '../types/curriculum';

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  return getLocalDateKey(dt);
}

export interface LevelProgressSummary {
  completedCount: number;
  totalCount: number;
  percent: number;
  is100Percent: boolean;
}

/**
 * Computes completion across all lessons + optional dialogue of a level.
 */
export function getLevelProgress(
  level: Level,
  state: UserState
): LevelProgressSummary {
  if (level.comingSoon || level.lessons.length === 0) {
    return { completedCount: 0, totalCount: 0, percent: 0, is100Percent: false };
  }

  const lessonDoneCount = level.lessons.filter((l) =>
    state.completedLessonIds.includes(l.id)
  ).length;
  const hasDialogue = Boolean(level.dialogue);
  const dialogueDoneCount =
    hasDialogue && level.dialogue && state.completedDialogueIds.includes(level.dialogue.id)
      ? 1
      : 0;

  const totalCount = level.lessons.length + (hasDialogue ? 1 : 0);
  const completedCount = lessonDoneCount + dialogueDoneCount;
  const percent = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  return {
    completedCount,
    totalCount,
    percent,
    is100Percent: totalCount > 0 && completedCount === totalCount,
  };
}

export function getPassedExamForLevel(
  levelId: string,
  state: UserState
): ExamAttempt | undefined {
  return state.examAttempts.find(
    (attempt) => attempt.levelId === levelId && attempt.passed && attempt.scorePercent > 80
  );
}

export function getLatestExamAttemptForLevel(
  levelId: string,
  state: UserState
): ExamAttempt | undefined {
  const matches = state.examAttempts.filter((a) => a.levelId === levelId);
  return matches.length > 0 ? matches[matches.length - 1] : undefined;
}

/**
 * Strict double mastery gate:
 * Level N (>1) is unlocked ONLY when Level N-1 is 100% completed AND has a passed exam (> 80%).
 */
export function isLevelUnlocked(
  levelOrder: number,
  levels: Level[],
  state: UserState
): boolean {
  const target = levels.find((l) => l.order === levelOrder);
  if (!target || target.comingSoon) {
    return false;
  }
  if (levelOrder <= 1) {
    return true;
  }

  const previous = levels.find((l) => l.order === levelOrder - 1);
  if (!previous) {
    return false;
  }

  const prevProgress = getLevelProgress(previous, state);
  const prevPassed = Boolean(getPassedExamForLevel(previous.id, state));

  if (target.cefr === 'A2' && previous.cefr === 'A1') {
    const a1MasterPassed = Boolean(getPassedExamForLevel('a1-master', state));
    return prevProgress.is100Percent && prevPassed && a1MasterPassed;
  }

  return prevProgress.is100Percent && prevPassed;
}

export interface ExamUnlockStatus {
  unlocked: boolean;
  needsRemediation: boolean;
  failedExerciseIds: string[];
  passedAttempt?: ExamAttempt;
}

/**
 * Exam unlocks strictly at 100% level progress.
 * If the latest failed attempt has not completed remediation yet, flags needsRemediation = true.
 */
export function isExamUnlocked(
  level: Level,
  state: UserState
): ExamUnlockStatus {
  const progress = getLevelProgress(level, state);
  const passedAttempt = getPassedExamForLevel(level.id, state);
  const latestAttempt = getLatestExamAttemptForLevel(level.id, state);

  if (!progress.is100Percent) {
    return {
      unlocked: false,
      needsRemediation: false,
      failedExerciseIds: [],
      passedAttempt,
    };
  }

  if (
    latestAttempt &&
    !latestAttempt.passed &&
    !latestAttempt.remediationCompleted &&
    latestAttempt.failedExerciseIds.length > 0
  ) {
    return {
      unlocked: true,
      needsRemediation: true,
      failedExerciseIds: latestAttempt.failedExerciseIds,
      passedAttempt,
    };
  }

  return {
    unlocked: true,
    needsRemediation: false,
    failedExerciseIds: [],
    passedAttempt,
  };
}

export interface ExamAnswerInput {
  exerciseId: string;
  correct: boolean;
}

export interface ExamEvaluation {
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  passed: boolean;
  failedExerciseIds: string[];
}

/**
 * Evaluates a level final exam.
 * Passing requires STRICTLY > 80% (e.g. 80% fails, 81%+ or 9/10 passes).
 */
export function evaluateExam(answers: ExamAnswerInput[]): ExamEvaluation {
  const totalCount = answers.length;
  if (totalCount === 0) {
    return {
      scorePercent: 0,
      correctCount: 0,
      totalCount: 0,
      passed: false,
      failedExerciseIds: [],
    };
  }

  const correctCount = answers.filter((a) => a.correct).length;
  const scorePercent = Math.round((correctCount / totalCount) * 100);
  const passed = scorePercent > 80;
  const failedExerciseIds = answers
    .filter((a) => !a.correct)
    .map((a) => a.exerciseId);

  return {
    scorePercent,
    correctCount,
    totalCount,
    passed,
    failedExerciseIds,
  };
}

/**
 * Returns the active streak count taking missed days into account.
 */
export function getEffectiveStreak(
  state: UserState,
  todayKey: string = getLocalDateKey()
): number {
  if (!state.lastGoalCompletedDate) {
    return 0;
  }
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  if (
    state.lastGoalCompletedDate === todayKey ||
    state.lastGoalCompletedDate === yesterdayKey
  ) {
    return state.currentStreak;
  }
  return 0;
}

export interface StreakUpdateResult {
  nextState: UserState;
  goalJustCompletedToday: boolean;
}

/**
 * Records newly learned vocab for today and increments the strict daily streak
 * ONLY once today's unique new vocab reaches >= state.dailyGoal.
 */
export function recordNewVocabAndStreak(
  state: UserState,
  newlyLearnedIds: string[],
  todayKey: string = getLocalDateKey()
): StreakUpdateResult {
  const baseTodayIds =
    state.todayDate === todayKey ? state.todayNewVocabIds : [];
  const mergedTodayIds = Array.from(
    new Set([...baseTodayIds, ...newlyLearnedIds])
  );

  const alreadyCompletedToday = state.lastGoalCompletedDate === todayKey;
  const reachedGoalNow = mergedTodayIds.length >= state.dailyGoal;

  let nextStreak = getEffectiveStreak(state, todayKey);
  let nextLongest = state.longestStreak;
  let nextLastGoalDate = state.lastGoalCompletedDate;
  let nextCompletedDates = state.completedDates;
  let goalJustCompletedToday = false;

  if (!alreadyCompletedToday && reachedGoalNow) {
    const yesterdayKey = addDaysToDateKey(todayKey, -1);
    nextStreak =
      state.lastGoalCompletedDate === yesterdayKey
        ? state.currentStreak + 1
        : 1;
    nextLongest = Math.max(nextLongest, nextStreak);
    nextLastGoalDate = todayKey;
    nextCompletedDates = Array.from(new Set([...state.completedDates, todayKey]));
    goalJustCompletedToday = true;
  }

  return {
    goalJustCompletedToday,
    nextState: {
      ...state,
      todayDate: todayKey,
      todayNewVocabIds: mergedTodayIds,
      currentStreak: nextStreak,
      longestStreak: nextLongest,
      lastGoalCompletedDate: nextLastGoalDate,
      completedDates: nextCompletedDates,
    },
  };
}

const SRS_INTERVAL_DAYS = [1, 3, 7, 14, 30];

export function scheduleSrsReview(
  prev: VocabProgress | undefined,
  vocabId: string,
  isCorrect: boolean,
  todayKey: string = getLocalDateKey(),
  pronunciationScore?: number
): VocabProgress {
  const prevLevel = prev?.masteryLevel ?? 0;
  const nextMastery = isCorrect
    ? Math.min(5, prevLevel + 1)
    : Math.max(0, prevLevel - 1);

  const daysUntilNext = isCorrect
    ? SRS_INTERVAL_DAYS[Math.min(nextMastery, SRS_INTERVAL_DAYS.length - 1)]
    : 1;

  const prevBest = prev?.pronunciationBest;
  const nextBest =
    pronunciationScore !== undefined
      ? Math.max(prevBest ?? 0, pronunciationScore)
      : prevBest;

  return {
    vocabId,
    masteryLevel: nextMastery,
    nextReviewDate: addDaysToDateKey(todayKey, daysUntilNext),
    wrongCount: (prev?.wrongCount ?? 0) + (isCorrect ? 0 : 1),
    correctCount: (prev?.correctCount ?? 0) + (isCorrect ? 1 : 0),
    lastPracticedDate: todayKey,
    pronunciationBest: nextBest,
  };
}

export function getDueVocabIds(
  state: UserState,
  todayKey: string = getLocalDateKey()
): string[] {
  return Object.values(state.vocabProgress)
    .filter((item) => item.nextReviewDate <= todayKey)
    .sort((a, b) => a.masteryLevel - b.masteryLevel)
    .map((item) => item.vocabId);
}

export function computeNewlyUnlockedBadges(
  state: UserState,
  levels: Level[],
  allBadges: BadgeDefinition[]
): string[] {
  const unlocked = new Set(state.unlockedBadgeIds);
  const learnedCount = Object.keys(state.vocabProgress).length;
  const passedLevelIds = new Set(
    state.examAttempts.filter((a) => a.passed && a.scorePercent > 80).map((a) => a.levelId)
  );

  const checks: Record<string, boolean> = {
    first_lesson: state.completedLessonIds.length >= 1,
    daily_goal_1: state.completedDates.length >= 1,
    streak_3: state.longestStreak >= 3,
    streak_7: state.longestStreak >= 7,
    first_pronunciation: state.pronunciationSessionsCompleted >= 1,
    first_dialogue: state.completedDialogueIds.length >= 1,
    free_chat_1: state.freeChatSessionsCompleted >= 1,
    vocab_25: learnedCount >= 25,
    vocab_100: learnedCount >= 100,
    vocab_200: learnedCount >= 200,
    master_l1: passedLevelIds.has('a1-l1') && getLevelProgress(levels[0], state).is100Percent,
    master_l2:
      Boolean(levels[1]) &&
      passedLevelIds.has('a1-l2') &&
      getLevelProgress(levels[1], state).is100Percent,
    master_l3:
      Boolean(levels[2]) &&
      passedLevelIds.has('a1-l3') &&
      getLevelProgress(levels[2], state).is100Percent,
    master_l5:
      Boolean(levels[4]) &&
      passedLevelIds.has('a1-l5') &&
      getLevelProgress(levels[4], state).is100Percent,
    master_l10:
      Boolean(levels[9]) &&
      passedLevelIds.has('a1-l10') &&
      getLevelProgress(levels[9], state).is100Percent,
    a1_certificate: passedLevelIds.has('a1-master'),
    master_a2_l1:
      Boolean(levels[10]) &&
      passedLevelIds.has('a2-l1') &&
      getLevelProgress(levels[10], state).is100Percent,
    master_a2_l5:
      Boolean(levels[14]) &&
      passedLevelIds.has('a2-l5') &&
      getLevelProgress(levels[14], state).is100Percent,
    a2_certificate: passedLevelIds.has('a2-master'),
  };

  const newlyUnlocked: string[] = [];
  for (const badge of allBadges) {
    if (!unlocked.has(badge.id) && checks[badge.id]) {
      newlyUnlocked.push(badge.id);
    }
  }
  return newlyUnlocked;
}

export const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

export function isAudioTemporarilyMuted(
  state: UserState,
  now: number = Date.now()
): boolean {
  return state.audioMutedUntil !== null && state.audioMutedUntil > now;
}

export function isSpeakingTemporarilyMuted(
  state: UserState,
  now: number = Date.now()
): boolean {
  return state.speakingMutedUntil !== null && state.speakingMutedUntil > now;
}

export function getMuteRemainingMinutes(
  until: number | null,
  now: number = Date.now()
): number {
  if (until === null || until <= now) {
    return 0;
  }
  return Math.ceil((until - now) / 60000);
}
