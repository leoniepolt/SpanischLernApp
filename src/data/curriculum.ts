import type { DialogueScenario, Lesson, Level, VocabItem } from '../types/curriculum';
import { LEVEL_1 } from './level1';
import { LEVEL_2 } from './level2';
import { LEVEL_3 } from './level3';

const ROADMAP_LEVELS: Level[] = [
  {
    id: 'a1-l4',
    cefr: 'A1',
    order: 4,
    title: 'Essen, Trinken & Café',
    description: 'Bestellen mit querer & por favor, Café-Dialoge, hay (es gibt).',
    topicTags: ['Café', 'querer', 'hay'],
    comingSoon: true,
    vocab: [],
    lessons: [],
    examQuestions: [],
    grammarTips: [],
  },
  {
    id: 'a1-l5',
    cefr: 'A1',
    order: 5,
    title: 'Alltag, Wochentage & Uhrzeit',
    description: 'Regelmäßige Verben auf -ar, -er, -ir und Tagesabläufe.',
    topicTags: ['Präsens', 'Uhrzeit', 'Alltag'],
    comingSoon: true,
    vocab: [],
    lessons: [],
    examQuestions: [],
    grammarTips: [],
  },
  {
    id: 'a1-l6',
    cefr: 'A1',
    order: 6,
    title: 'Zuhause & Wohnen',
    description: 'Ortsangaben mit estar und der Unterschied zu ser.',
    topicTags: ['ser vs. estar', 'Wohnung'],
    comingSoon: true,
    vocab: [],
    lessons: [],
    examQuestions: [],
    grammarTips: [],
  },
  {
    id: 'a1-l7',
    cefr: 'A1',
    order: 7,
    title: 'Stadt, Orte & Wege',
    description: 'Bewegung mit ir a und einfache Wegbeschreibungen.',
    topicTags: ['ir a', 'Richtungen'],
    comingSoon: true,
    vocab: [],
    lessons: [],
    examQuestions: [],
    grammarTips: [],
  },
  {
    id: 'a1-l8',
    cefr: 'A1',
    order: 8,
    title: 'Einkaufen, Farben & Kleidung',
    description: 'Preise erfragen (¿Cuánto cuesta?) und Adjektiv-Angleichung.',
    topicTags: ['Shopping', 'Adjektive'],
    comingSoon: true,
    vocab: [],
    lessons: [],
    examQuestions: [],
    grammarTips: [],
  },
  {
    id: 'a1-l9',
    cefr: 'A1',
    order: 9,
    title: 'Freizeit, Hobbys & Wetter',
    description: 'Vorlieben ausdrücken mit gustar (me gusta / me gustan).',
    topicTags: ['gustar', 'Wetter'],
    comingSoon: true,
    vocab: [],
    lessons: [],
    examQuestions: [],
    grammarTips: [],
  },
  {
    id: 'a1-l10',
    cefr: 'A1',
    order: 10,
    title: 'Körper, Gesundheit & Gefühle',
    description: 'doler, estar + Adjektiv und Vorbereitung auf die A1-Gesamtprüfung.',
    topicTags: ['Gesundheit', 'A1-Abschluss'],
    comingSoon: true,
    vocab: [],
    lessons: [],
    examQuestions: [],
    grammarTips: [],
  },
];

export const LEVELS: Level[] = [LEVEL_1, LEVEL_2, LEVEL_3, ...ROADMAP_LEVELS];

export const ALL_VOCAB: VocabItem[] = LEVELS.flatMap((l) => l.vocab);

export const ALL_LESSONS: Lesson[] = LEVELS.flatMap((l) => l.lessons);

export const ALL_DIALOGUES: DialogueScenario[] = LEVELS.flatMap((l) =>
  l.dialogue ? [l.dialogue] : []
);

export function getLevelById(levelId: string): Level | undefined {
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
