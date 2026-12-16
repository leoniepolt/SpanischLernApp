import type { DialogueScenario, Lesson, Level, VocabItem } from '../types/curriculum';
import { LEVEL_1 } from './level1';
import { LEVEL_2 } from './level2';
import { LEVEL_3 } from './level3';
import { LEVEL_4, LEVEL_5, LEVEL_6, LEVEL_7 } from './levels4to7';
import { LEVEL_8, LEVEL_9, LEVEL_10 } from './levels8to10';

export const LEVELS: Level[] = [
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

/**
 * Curated 15-question comprehensive A1 Final Exam spanning Levels 1–10.
 * Unlocks once Level 10 is mastered (100% + >80% exam) and requires >80% (>= 13/15).
 */
export const A1_MASTER_LEVEL: Level = {
  id: 'a1-master',
  cefr: 'A1',
  order: 11,
  title: 'A1-Gesamtprüfung (Übergang zu A2)',
  description:
    'Zeige in 15 gemischten Aufgaben aus allen 10 Leveln, dass du A1 Castellano sicher beherrschst.',
  topicTags: ['Gesamtes A1', 'Castellano', '> 80 %'],
  vocab: [],
  lessons: [],
  grammarTips: [],
  examQuestions: [
    LEVEL_1.examQuestions[1], // ¿Cómo te llamas?
    LEVEL_2.examQuestions[4], // ¿Vosotros habláis español?
    LEVEL_2.examQuestions[0], // Mi amigo tiene diez años
    LEVEL_3.examQuestions[2], // Mis amigas hablan español
    LEVEL_4.examQuestions[0], // Quiero un zumo, por favor
    LEVEL_4.examQuestions[1], // El agua está muy fría
    LEVEL_5.examQuestions[3], // ¿Vosotros coméis fruta?
    LEVEL_5.examQuestions[0], // El lunes trabajo en Madrid
    LEVEL_6.examQuestions[0], // El libro está en la mesa
    LEVEL_7.examQuestions[0], // Voy al supermercado a pie
    LEVEL_7.examQuestions[1], // ¿Vosotros vais al cine hoy?
    LEVEL_8.examQuestions[0], // Quiero una camisa blanca
    LEVEL_8.examQuestions[1], // ¿Cuánto cuestan estos pantalones?
    LEVEL_9.examQuestions[0], // Me gustan mucho los deportes
    LEVEL_10.examQuestions[0], // Me duele la mano derecha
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
