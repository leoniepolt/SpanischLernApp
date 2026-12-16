export type DailyGoal = 5 | 10 | 15;

export type ExerciseType =
  | 'word_bank'
  | 'cloze'
  | 'translate'
  | 'listen'
  | 'pronounce'
  | 'reading';

export interface VocabItem {
  id: string;
  levelId: string;
  es: string;
  de: string;
  article?: string;
  wordType: 'Substantiv' | 'Verb' | 'Adjektiv' | 'Ausdruck' | 'Zahl' | 'Pronomen' | 'Adverb';
  exampleEs: string;
  exampleDe: string;
  grammarNote: string;
}

export interface SentenceExercise {
  id: string;
  lessonId: string;
  vocabId: string;
  type: ExerciseType;
  promptDe: string;
  /** Optional Spanish sentence shown on screen (e.g. for cloze with '___' or pronounce target). */
  sentenceEs?: string;
  /** Canonical primary Spanish or German answer depending on direction. */
  correctAnswer: string;
  /** Additional accepted answers (e.g. without optional subject pronoun or feminine/masculine variant). */
  acceptedAnswers?: string[];
  /** Word bank tiles or multiple-choice options. */
  options?: string[];
  /** Distractor words mixed into word_bank. */
  distractors?: string[];
  /** Short German explanation shown after answering ("Warum ist das so?"). */
  explanationDe: string;
}

export interface Lesson {
  id: string;
  levelId: string;
  order: number;
  title: string;
  subtitle: string;
  vocabIds: string[];
  exercises: SentenceExercise[];
}

export interface DialogueTurn {
  id: string;
  speaker: 'app' | 'user';
  speakerName: string;
  textEs: string;
  translationDe: string;
  /** For user turns: intention prompt in German. */
  goalDe?: string;
  /** Accepted spoken/typed variants for user turns. */
  acceptedVariants?: string[];
  /** Quick tap suggestion chips if user cannot speak. */
  suggestionChips?: string[];
  tipDe?: string;
}

export interface DialogueScenario {
  id: string;
  levelId: string;
  title: string;
  settingDe: string;
  turns: DialogueTurn[];
}

export interface GrammarTip {
  id: string;
  levelId: string;
  title: string;
  summaryDe: string;
  examples: Array<{ es: string; de: string }>;
}

export interface Level {
  id: string;
  cefr: 'A1' | 'A2';
  order: number;
  title: string;
  description: string;
  topicTags: string[];
  comingSoon?: boolean;
  vocab: VocabItem[];
  lessons: Lesson[];
  dialogue?: DialogueScenario;
  examQuestions: SentenceExercise[];
  grammarTips: GrammarTip[];
}

export interface VocabProgress {
  vocabId: string;
  /** 0 (new) to 5 (mastered). */
  masteryLevel: number;
  /** Local YYYY-MM-DD when next SRS review is due. */
  nextReviewDate: string;
  wrongCount: number;
  correctCount: number;
  lastPracticedDate: string;
  pronunciationBest?: number;
}

export interface ExamAttempt {
  id: string;
  levelId: string;
  date: string;
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  passed: boolean;
  failedExerciseIds: string[];
  remediationCompleted: boolean;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface UserState {
  hasOnboarded: boolean;
  dailyGoal: DailyGoal;
  currentStreak: number;
  longestStreak: number;
  lastGoalCompletedDate: string | null;
  completedDates: string[];
  todayDate: string;
  todayNewVocabIds: string[];
  totalXp: number;
  completedLessonIds: string[];
  completedDialogueIds: string[];
  vocabProgress: Record<string, VocabProgress>;
  examAttempts: ExamAttempt[];
  unlockedBadgeIds: string[];
  pronunciationSessionsCompleted: number;
  freeChatSessionsCompleted: number;
  geminiApiKey: string;
  micEnabled: boolean;
  preferSlowAudio: boolean;
  audioMutedUntil: number | null;
  speakingMutedUntil: number | null;
}
