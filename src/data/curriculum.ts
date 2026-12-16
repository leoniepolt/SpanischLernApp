import type { DialogueScenario, Lesson, Level, VocabItem } from '../types/curriculum';
import { LEVEL_1 } from './level1';
import { LEVEL_2 } from './level2';
import { LEVEL_3 } from './level3';
import { LEVEL_4, LEVEL_5, LEVEL_6, LEVEL_7 } from './levels4to7';
import { LEVEL_8, LEVEL_9, LEVEL_10 } from './levels8to10';
import { A2_LEVEL_1, A2_LEVEL_2, A2_LEVEL_3, A2_LEVEL_4, A2_LEVEL_5, A2_LEVELS } from './levelsA2';

export const A1_LEVELS: Level[] = [
  LEVEL_1,
  LEVEL_2,
  LEVEL_3,
  LEVEL_4,
  LEVEL_5,
  LEVEL_6,
  LEVEL_7,
  LEVEL_8,
  LEVEL_9,
  LEVEL_10,
];

export { A2_LEVELS };

export const LEVELS: Level[] = [...A1_LEVELS, ...A2_LEVELS];

/**
 * Curated 15-question comprehensive A1 Final Exam spanning Levels 1–10.
 * Unlocks once Level 10 is mastered (100% + >80% exam) and requires >80% (>= 13/15).
 */
export const A1_MASTER_LEVEL: Level = {
  id: 'a1-master',
  cefr: 'A1',
  order: 100,
  title: 'A1-Gesamtprüfung (Übergang zu A2)',
  description:
    'Zeige in 15 gemischten Aufgaben aus allen 10 A1-Leveln, dass du A1 Castellano sicher beherrschst und schalte A2 frei.',
  topicTags: ['Gesamtes A1', 'Castellano', '> 80 %'],
  vocab: [],
  lessons: [],
  grammarTips: [],
  examQuestions: [
    LEVEL_1.examQuestions[1],
    LEVEL_2.examQuestions[4],
    LEVEL_2.examQuestions[0],
    LEVEL_3.examQuestions[2],
    LEVEL_4.examQuestions[0],
    LEVEL_4.examQuestions[1],
    LEVEL_5.examQuestions[3],
    LEVEL_5.examQuestions[0],
    LEVEL_6.examQuestions[0],
    LEVEL_7.examQuestions[0],
    LEVEL_7.examQuestions[1],
    LEVEL_8.examQuestions[0],
    LEVEL_8.examQuestions[1],
    LEVEL_9.examQuestions[0],
    LEVEL_10.examQuestions[0],
  ],
};

/**
 * Curated 15-question comprehensive A2 Final Exam spanning A2 Levels 1–5.
 * Unlocks once A2 Level 5 is mastered (100% + >80% exam) and requires >80% (>= 13/15).
 */
export const A2_MASTER_LEVEL: Level = {
  id: 'a2-master',
  cefr: 'A2',
  order: 200,
  title: 'A2-Gesamtprüfung (Abschluss A2)',
  description:
    'Beweise in 15 Aufgaben über Vergangenheit, Reisen, Vergleiche und Zukunft, dass du das gesamte Niveau A2 beherrschst.',
  topicTags: ['Gesamtes A2', 'Castellano', '> 80 %'],
  vocab: [],
  lessons: [],
  grammarTips: [],
  examQuestions: [
    A2_LEVEL_1.examQuestions[0],
    A2_LEVEL_1.examQuestions[1],
    A2_LEVEL_1.examQuestions[3],
    A2_LEVEL_2.examQuestions[0],
    A2_LEVEL_2.examQuestions[1],
    A2_LEVEL_2.examQuestions[4],
    A2_LEVEL_3.examQuestions[0],
    A2_LEVEL_3.examQuestions[1],
    A2_LEVEL_3.examQuestions[5],
    A2_LEVEL_4.examQuestions[0],
    A2_LEVEL_4.examQuestions[1],
    A2_LEVEL_4.examQuestions[4],
    A2_LEVEL_5.examQuestions[0],
    A2_LEVEL_5.examQuestions[1],
    A2_LEVEL_5.examQuestions[4],
  ],
};

export const ALL_VOCAB: VocabItem[] = LEVELS.flatMap((l) => l.vocab);

export const ALL_LESSONS: Lesson[] = LEVELS.flatMap((l) => l.lessons);

export const ALL_DIALOGUES: DialogueScenario[] = LEVELS.flatMap((l) =>
  l.dialogue ? [l.dialogue] : []
);

export function getLevelById(levelId: string): Level | undefined {
  if (levelId === A1_MASTER_LEVEL.id) {
    return A1_MASTER_LEVEL;
  }
  if (levelId === A2_MASTER_LEVEL.id) {
    return A2_MASTER_LEVEL;
  }
  return LEVELS.find((l) => l.id === levelId);
}

export function getLessonById(lessonId: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.id === lessonId);
}

export function getDialogueById(dialogueId: string): DialogueScenario | undefined {
  return ALL_DIALOGUES.find((d) => d.id === dialogueId);
}

export function getVocabById(vocabId: string): VocabItem | undefined {
  return ALL_VOCAB.find((v) => v.id === vocabId);
}
