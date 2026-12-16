export type MainTabParamList = {
  Lernpfad: undefined;
  Sprechen: undefined;
  Vokabelbuch: undefined;
  Profil: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  Lesson: { lessonId: string };
  Dialogue: { dialogueId: string };
  Exam: { levelId: string; mode: 'exam' | 'remediation' };
  Review: { mode: 'srs' | 'pronunciation' };
  FreeChat: { scenarioId?: string };
};
