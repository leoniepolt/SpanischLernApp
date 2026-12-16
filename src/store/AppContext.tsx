import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { BADGES } from '../data/badges';
import { LEVELS } from '../data/curriculum';
import type {
  BadgeDefinition,
  DailyGoal,
  ExamAttempt,
  UserState,
} from '../types/curriculum';
import {
  computeNewlyUnlockedBadges,
  evaluateExam,
  FIFTEEN_MINUTES_MS,
  getEffectiveStreak,
  getLocalDateKey,
  getMuteRemainingMinutes,
  isAudioTemporarilyMuted,
  isSpeakingTemporarilyMuted,
  recordNewVocabAndStreak,
  scheduleSrsReview,
  type ExamAnswerInput,
  type ExamEvaluation,
} from '../utils/progression';

const STORAGE_KEY = '@vamos_user_state_v1';

export function createInitialUserState(todayKey: string = getLocalDateKey()): UserState {
  return {
    hasOnboarded: false,
    dailyGoal: 10,
    currentStreak: 0,
    longestStreak: 0,
    lastGoalCompletedDate: null,
    completedDates: [],
    todayDate: todayKey,
    todayNewVocabIds: [],
    totalXp: 0,
    completedLessonIds: [],
    completedDialogueIds: [],
    vocabProgress: {},
    examAttempts: [],
    unlockedBadgeIds: [],
    pronunciationSessionsCompleted: 0,
    freeChatSessionsCompleted: 0,
    geminiApiKey: '',
    micEnabled: true,
    preferSlowAudio: false,
    audioMutedUntil: null,
    speakingMutedUntil: null,
  };
}

export interface VocabExerciseOutcome {
  vocabId: string;
  isCorrect: boolean;
  pronunciationScore?: number;
}

export interface LessonCompletionSummary {
  xpEarned: number;
  newVocabCount: number;
  goalJustCompletedToday: boolean;
  newlyUnlockedBadges: BadgeDefinition[];
}

interface AppContextValue {
  state: UserState;
  isHydrated: boolean;
  effectiveStreak: number;
  todayNewVocabCount: number;
  isAudioMuted: boolean;
  isSpeakingMuted: boolean;
  audioMuteMinutesLeft: number;
  speakingMuteMinutesLeft: number;
  completeOnboarding: (dailyGoal: DailyGoal) => void;
  setDailyGoal: (dailyGoal: DailyGoal) => void;
  toggleMicEnabled: () => void;
  togglePreferSlowAudio: () => void;
  muteAudioFor15Min: () => void;
  muteSpeakingFor15Min: () => void;
  unmuteAudio: () => void;
  unmuteSpeaking: () => void;
  completeLesson: (
    lessonId: string,
    vocabIdsInLesson: string[],
    outcomes: VocabExerciseOutcome[],
    xpEarned: number,
    didPronunciation: boolean
  ) => LessonCompletionSummary;
  completeDialogue: (
    dialogueId: string,
    xpEarned: number
  ) => { newlyUnlockedBadges: BadgeDefinition[] };
  submitExamAttempt: (
    levelId: string,
    answers: ExamAnswerInput[]
  ) => { evaluation: ExamEvaluation; attempt: ExamAttempt; newlyUnlockedBadges: BadgeDefinition[] };
  completeExamRemediation: (levelId: string) => void;
  recordSrsReview: (
    outcomes: VocabExerciseOutcome[],
    xpEarned: number
  ) => { newlyUnlockedBadges: BadgeDefinition[] };
  recordPronunciationPractice: (
    outcomes: VocabExerciseOutcome[],
    xpEarned: number
  ) => { newlyUnlockedBadges: BadgeDefinition[] };
  recordFreeChatSession: (
    xpEarned: number
  ) => { newlyUnlockedBadges: BadgeDefinition[] };
  setGeminiApiKey: (key: string) => void;
  resetProgress: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<UserState>(() => createInitialUserState());
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!mounted) return;
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as Partial<UserState>;
            const todayKey = getLocalDateKey();
            const base = createInitialUserState(todayKey);
            const merged: UserState = {
              ...base,
              ...parsed,
              todayDate: todayKey,
              todayNewVocabIds:
                parsed.todayDate === todayKey
                  ? parsed.todayNewVocabIds ?? []
                  : [],
            };
            merged.currentStreak = getEffectiveStreak(merged, todayKey);
            setState(merged);
          } catch {
            // Fall back to fresh initial state if corrupted
          }
        }
        setIsHydrated(true);
      })
      .catch(() => {
        if (mounted) setIsHydrated(true);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const persistState = (next: UserState) => {
    setState(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {
      // Ignore storage write errors in restricted environments
    });
  };

  const applyBadges = (candidate: UserState): { finalState: UserState; newlyUnlockedBadges: BadgeDefinition[] } => {
    const newBadgeIds = computeNewlyUnlockedBadges(candidate, LEVELS, BADGES);
    if (newBadgeIds.length === 0) {
      return { finalState: candidate, newlyUnlockedBadges: [] };
    }
    const finalState: UserState = {
      ...candidate,
      unlockedBadgeIds: [...candidate.unlockedBadgeIds, ...newBadgeIds],
    };
    const newlyUnlockedBadges = BADGES.filter((b) => newBadgeIds.includes(b.id));
    return { finalState, newlyUnlockedBadges };
  };

  const completeOnboarding = (dailyGoal: DailyGoal) => {
    const todayKey = getLocalDateKey();
    persistState({
      ...state,
      hasOnboarded: true,
      dailyGoal,
      todayDate: todayKey,
    });
  };

  const setDailyGoal = (dailyGoal: DailyGoal) => {
    const todayKey = getLocalDateKey();
    const { nextState } = recordNewVocabAndStreak(
      { ...state, dailyGoal },
      [],
      todayKey
    );
    const { finalState } = applyBadges(nextState);
    persistState(finalState);
  };

  const toggleMicEnabled = () => {
    persistState({ ...state, micEnabled: !state.micEnabled });
  };

  const togglePreferSlowAudio = () => {
    persistState({ ...state, preferSlowAudio: !state.preferSlowAudio });
  };

  const completeLesson = (
    lessonId: string,
    vocabIdsInLesson: string[],
    outcomes: VocabExerciseOutcome[],
    xpEarned: number,
    didPronunciation: boolean
  ): LessonCompletionSummary => {
    const todayKey = getLocalDateKey();
    const newlyLearned = vocabIdsInLesson.filter(
      (id) => !state.vocabProgress[id]
    );

    const updatedProgress = { ...state.vocabProgress };
    for (const id of vocabIdsInLesson) {
      if (!updatedProgress[id]) {
        updatedProgress[id] = scheduleSrsReview(undefined, id, true, todayKey);
      }
    }
    for (const outcome of outcomes) {
      updatedProgress[outcome.vocabId] = scheduleSrsReview(
        updatedProgress[outcome.vocabId],
        outcome.vocabId,
        outcome.isCorrect,
        todayKey,
        outcome.pronunciationScore
      );
    }

    const completedLessonIds = state.completedLessonIds.includes(lessonId)
      ? state.completedLessonIds
      : [...state.completedLessonIds, lessonId];

    const intermediate: UserState = {
      ...state,
      totalXp: state.totalXp + xpEarned,
      completedLessonIds,
      vocabProgress: updatedProgress,
      pronunciationSessionsCompleted:
        state.pronunciationSessionsCompleted + (didPronunciation ? 1 : 0),
    };

    const { nextState, goalJustCompletedToday } = recordNewVocabAndStreak(
      intermediate,
      newlyLearned,
      todayKey
    );
    const { finalState, newlyUnlockedBadges } = applyBadges(nextState);
    persistState(finalState);

    return {
      xpEarned,
      newVocabCount: newlyLearned.length,
      goalJustCompletedToday,
      newlyUnlockedBadges,
    };
  };

  const completeDialogue = (dialogueId: string, xpEarned: number) => {
    const completedDialogueIds = state.completedDialogueIds.includes(dialogueId)
      ? state.completedDialogueIds
      : [...state.completedDialogueIds, dialogueId];

    const candidate: UserState = {
      ...state,
      totalXp: state.totalXp + xpEarned,
      completedDialogueIds,
      pronunciationSessionsCompleted: state.pronunciationSessionsCompleted + 1,
    };
    const { finalState, newlyUnlockedBadges } = applyBadges(candidate);
    persistState(finalState);
    return { newlyUnlockedBadges };
  };

  const submitExamAttempt = (levelId: string, answers: ExamAnswerInput[]) => {
    const todayKey = getLocalDateKey();
    const evaluation = evaluateExam(answers);
    const attempt: ExamAttempt = {
      id: `attempt-${Date.now()}`,
      levelId,
      date: todayKey,
      scorePercent: evaluation.scorePercent,
      correctCount: evaluation.correctCount,
      totalCount: evaluation.totalCount,
      passed: evaluation.passed,
      failedExerciseIds: evaluation.failedExerciseIds,
      remediationCompleted: evaluation.passed,
    };

    const xpBonus = evaluation.passed ? 50 : 15;
    const candidate: UserState = {
      ...state,
      totalXp: state.totalXp + xpBonus,
      examAttempts: [...state.examAttempts, attempt],
    };
    const { finalState, newlyUnlockedBadges } = applyBadges(candidate);
    persistState(finalState);
    return { evaluation, attempt, newlyUnlockedBadges };
  };

  const completeExamRemediation = (levelId: string) => {
    const idxFromEnd = [...state.examAttempts]
      .reverse()
      .findIndex((a) => a.levelId === levelId && !a.passed);
    if (idxFromEnd === -1) return;

    const targetIndex = state.examAttempts.length - 1 - idxFromEnd;
    const updatedAttempts = state.examAttempts.map((a, idx) =>
      idx === targetIndex ? { ...a, remediationCompleted: true } : a
    );
    persistState({
      ...state,
      totalXp: state.totalXp + 15,
      examAttempts: updatedAttempts,
    });
  };

  const recordSrsReview = (outcomes: VocabExerciseOutcome[], xpEarned: number) => {
    const todayKey = getLocalDateKey();
    const updatedProgress = { ...state.vocabProgress };
    for (const outcome of outcomes) {
      updatedProgress[outcome.vocabId] = scheduleSrsReview(
        updatedProgress[outcome.vocabId],
        outcome.vocabId,
        outcome.isCorrect,
        todayKey,
        outcome.pronunciationScore
      );
    }
    const candidate: UserState = {
      ...state,
      totalXp: state.totalXp + xpEarned,
      vocabProgress: updatedProgress,
    };
    const { finalState, newlyUnlockedBadges } = applyBadges(candidate);
    persistState(finalState);
    return { newlyUnlockedBadges };
  };

  const recordPronunciationPractice = (
    outcomes: VocabExerciseOutcome[],
    xpEarned: number
  ) => {
    const todayKey = getLocalDateKey();
    const updatedProgress = { ...state.vocabProgress };
    for (const outcome of outcomes) {
      updatedProgress[outcome.vocabId] = scheduleSrsReview(
        updatedProgress[outcome.vocabId],
        outcome.vocabId,
        outcome.isCorrect,
        todayKey,
        outcome.pronunciationScore
      );
    }
    const candidate: UserState = {
      ...state,
      totalXp: state.totalXp + xpEarned,
      vocabProgress: updatedProgress,
      pronunciationSessionsCompleted: state.pronunciationSessionsCompleted + 1,
    };
    const { finalState, newlyUnlockedBadges } = applyBadges(candidate);
    persistState(finalState);
    return { newlyUnlockedBadges };
  };

  const recordFreeChatSession = (xpEarned: number) => {
    const candidate: UserState = {
      ...state,
      totalXp: state.totalXp + xpEarned,
      freeChatSessionsCompleted: state.freeChatSessionsCompleted + 1,
    };
    const { finalState, newlyUnlockedBadges } = applyBadges(candidate);
    persistState(finalState);
    return { newlyUnlockedBadges };
  };

  const setGeminiApiKey = (key: string) => {
    persistState({ ...state, geminiApiKey: key.trim() });
  };

  const resetProgress = () => {
    const fresh = createInitialUserState();
    persistState(fresh);
  };

  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    if (!state.audioMutedUntil && !state.speakingMutedUntil) {
      return;
    }
    const timer = setInterval(() => {
      setNowTick(Date.now());
    }, 30000);
    return () => clearInterval(timer);
  }, [state.audioMutedUntil, state.speakingMutedUntil]);

  const muteAudioFor15Min = () => {
    const now = Date.now();
    setNowTick(now);
    persistState({ ...state, audioMutedUntil: now + FIFTEEN_MINUTES_MS });
  };

  const muteSpeakingFor15Min = () => {
    const now = Date.now();
    setNowTick(now);
    persistState({ ...state, speakingMutedUntil: now + FIFTEEN_MINUTES_MS });
  };

  const unmuteAudio = () => {
    persistState({ ...state, audioMutedUntil: null });
  };

  const unmuteSpeaking = () => {
    persistState({ ...state, speakingMutedUntil: null });
  };

  const isAudioMuted = isAudioTemporarilyMuted(state, nowTick);
  const isSpeakingMuted = isSpeakingTemporarilyMuted(state, nowTick);
  const audioMuteMinutesLeft = getMuteRemainingMinutes(
    state.audioMutedUntil,
    nowTick
  );
  const speakingMuteMinutesLeft = getMuteRemainingMinutes(
    state.speakingMutedUntil,
    nowTick
  );

  const todayKey = getLocalDateKey();
  const effectiveStreak = getEffectiveStreak(state, todayKey);
  const todayNewVocabCount =
    state.todayDate === todayKey ? state.todayNewVocabIds.length : 0;

  return (
    <AppContext.Provider
      value={{
        state,
        isHydrated,
        effectiveStreak,
        todayNewVocabCount,
        isAudioMuted,
        isSpeakingMuted,
        audioMuteMinutesLeft,
        speakingMuteMinutesLeft,
        completeOnboarding,
        setDailyGoal,
        toggleMicEnabled,
        togglePreferSlowAudio,
        muteAudioFor15Min,
        muteSpeakingFor15Min,
        unmuteAudio,
        unmuteSpeaking,
        completeLesson,
        completeDialogue,
        submitExamAttempt,
        completeExamRemediation,
        recordSrsReview,
        recordPronunciationPractice,
        recordFreeChatSession,
        setGeminiApiKey,
        resetProgress,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
