import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ExerciseRenderer,
  type ExerciseResultPayload,
} from '../components/ExerciseRenderer';
import { ProgressHeader } from '../components/ProgressHeader';
import { TactileButton } from '../components/TactileButton';
import { getLevelById } from '../data/curriculum';
import { useApp } from '../store/AppContext';
import { COLORS, RADII } from '../theme/colors';
import type { BadgeDefinition, SentenceExercise } from '../types/curriculum';
import type { RootStackParamList } from '../types/navigation';
import {
  isExamUnlocked,
  type ExamAnswerInput,
  type ExamEvaluation,
} from '../utils/progression';

type ExamRoute = RouteProp<RootStackParamList, 'Exam'>;
type Nav = NativeStackNavigationProp<RootStackParamList>;

export const ExamScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<ExamRoute>();
  const { state, submitExamAttempt, completeExamRemediation } = useApp();

  const level = getLevelById(route.params.levelId);
  const examStatus = level ? isExamUnlocked(level, state) : null;

  const initialMode: 'exam' | 'remediation' =
    route.params.mode === 'remediation' || examStatus?.needsRemediation
      ? 'remediation'
      : 'exam';

  const [mode, setMode] = useState<'exam' | 'remediation'>(initialMode);
  const [phase, setPhase] = useState<'intro' | 'active' | 'result'>('intro');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<ExamAnswerInput[]>([]);
  const [evaluation, setEvaluation] = useState<ExamEvaluation | null>(null);
  const [unlockedBadges, setUnlockedBadges] = useState<BadgeDefinition[]>([]);

  const activeQuestions: SentenceExercise[] = useMemo(() => {
    if (!level) return [];
    if (mode === 'remediation') {
      const failedIds =
        evaluation?.failedExerciseIds ?? examStatus?.failedExerciseIds ?? [];
      const filtered = level.examQuestions.filter((q) =>
        failedIds.includes(q.id)
      );
      return filtered.length > 0 ? filtered : level.examQuestions.slice(0, 3);
    }
    return level.examQuestions;
  }, [level, mode, evaluation, examStatus]);

  if (!level) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text>Level nicht gefunden.</Text>
          <TactileButton title="Zurück" onPress={() => navigation.goBack()} />
        </View>
      </SafeAreaView>
    );
  }

  const startSession = () => {
    setQuestionIndex(0);
    setAnswers([]);
    setPhase('active');
  };

  const handleAnswer = (res: ExerciseResultPayload) => {
    const current = activeQuestions[questionIndex];
    const nextAnswers: ExamAnswerInput[] = [
      ...answers,
      { exerciseId: current.id, correct: res.isCorrect },
    ];
    setAnswers(nextAnswers);

    if (questionIndex + 1 < activeQuestions.length) {
      setQuestionIndex((i) => i + 1);
    } else if (mode === 'exam') {
      const result = submitExamAttempt(level.id, nextAnswers);
      setEvaluation(result.evaluation);
      setUnlockedBadges(result.newlyUnlockedBadges);
      setPhase('result');
    } else {
      completeExamRemediation(level.id);
      setPhase('result');
    }
  };

  if (phase === 'intro') {
    const isRem = mode === 'remediation';
    return (
      <SafeAreaView style={styles.safe}>
        <ProgressHeader
          progress={0}
          onClose={() => navigation.goBack()}
          badgeText={isRem ? 'Fehler-Übungsrunde' : `Prüfung Level ${level.order}`}
          badgeTone={isRem ? 'danger' : 'gold'}
        />

        <ScrollView contentContainerStyle={styles.introContent}>
          <Text style={styles.bigIcon}>{isRem ? '🩺' : '🏆'}</Text>
          <Text style={styles.title}>
            {isRem
              ? 'Fehler-Übungsrunde (Pflicht)'
              : `Abschlussprüfung Level ${level.order}`}
          </Text>
          <Text style={styles.subtitle}>
            {isRem
              ? 'Übe genau die Sätze aus deinem letzten Prüfungsversuch mit ausführlichen Erklärungen. Danach kannst du die Prüfung sofort wiederholen.'
              : `Beweise, dass du „${level.title}“ sicher beherrschst, um Level ${level.order + 1} freizuschalten.`}
          </Text>

          <View style={styles.rulesCard}>
            {isRem ? (
              <>
                <Text style={styles.ruleLine}>
                  • {activeQuestions.length} gezielte Aufgaben aus deinen letzten Fehlern
                </Text>
                <Text style={styles.ruleLine}>
                  • Mit „Warum ist das so?“-Erklärungen nach jeder Aufgabe
                </Text>
                <Text style={styles.ruleLine}>
                  • Direkt danach: sofort neuer Prüfungsversuch ohne Wartezeit
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.ruleLine}>
                  • {activeQuestions.length} Aufgaben (Satzbau, Lückentext, Übersetzung, Hören)
                </Text>
                <Text style={styles.ruleLine}>
                  • Zum Bestehen brauchst du <Text style={styles.bold}>strikt mehr als 80 %</Text> (mind. {Math.floor(activeQuestions.length * 0.8) + 1} von {activeQuestions.length} richtig — 80 % reicht nicht)
                </Text>
                <Text style={styles.ruleLine}>
                  • Keine Tipps oder Erklärungen während der Prüfung
                </Text>
              </>
            )}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TactileButton
            title={
              isRem ? 'Fehler jetzt üben' : 'Abschlussprüfung starten'
            }
            onPress={startSession}
            variant={isRem ? 'danger' : 'gold'}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (phase === 'active') {
    const q = activeQuestions[questionIndex];
    return (
      <SafeAreaView style={styles.safe}>
        <ProgressHeader
          progress={questionIndex / activeQuestions.length}
          onClose={() => navigation.goBack()}
          badgeText={
            mode === 'exam'
              ? `Prüfung ${questionIndex + 1}/${activeQuestions.length}`
              : `Fehler-Übung ${questionIndex + 1}/${activeQuestions.length}`
          }
          badgeTone={mode === 'exam' ? 'gold' : 'danger'}
        />
        <ExerciseRenderer
          key={`${mode}-${q.id}-${questionIndex}`}
          exercise={q}
          examMode={mode === 'exam'}
          onNext={handleAnswer}
        />
      </SafeAreaView>
    );
  }

  // RESULT SCREEN
  if (mode === 'remediation') {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.resultCenter}>
          <Text style={styles.bigIcon}>💪</Text>
          <Text style={styles.title}>Fehler-Übungsrunde geschafft!</Text>
          <Text style={styles.subtitle}>
            Du hast deine Schwachstellen wiederholt (+15 XP). Jetzt bist du bereit für den nächsten Prüfungsversuch!
          </Text>
          <TactileButton
            title="Prüfung jetzt wiederholen"
            onPress={() => {
              setMode('exam');
              setEvaluation(null);
              setPhase('intro');
            }}
            variant="gold"
            style={{ width: '100%' }}
          />
          <TactileButton
            title="Später auf dem Lernpfad"
            onPress={() => navigation.goBack()}
            variant="outline"
            style={{ width: '100%' }}
          />
        </View>
      </SafeAreaView>
    );
  }

  const passed = evaluation?.passed ?? false;
  const failedQuestions = level.examQuestions.filter((q) =>
    evaluation?.failedExerciseIds.includes(q.id)
  );

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.resultScroll}>
        <Text style={styles.bigIcon}>{passed ? '🏆' : '📝'}</Text>
        <Text style={styles.title}>
          {passed ? '¡Felicidades! Bestanden!' : 'Knapp daneben (≤ 80 %)'}
        </Text>
        <Text style={styles.scoreBig}>
          {evaluation?.scorePercent ?? 0} % ({evaluation?.correctCount ?? 0}/
          {evaluation?.totalCount ?? 0})
        </Text>

        <Text style={styles.subtitle}>
          {passed
            ? level.id === 'a1-master'
              ? '¡Enhorabuena! Du hast die A1-Gesamtprüfung mit über 80 % bestanden und Sprachlevel A2 freigeschaltet!'
              : level.id === 'a2-master'
                ? '¡Fantástico! Du hast die A2-Gesamtprüfung mit über 80 % bestanden und das gesamte A2-Curriculum gemeistert!'
                : `Du hast über 80 % erreicht und damit Level ${level.order + 1} auf dem Lernpfad freigeschaltet!`
            : 'Für den Aufstieg brauchst du strikt mehr als 80 %. Übe jetzt kurz deine verfehlten Sätze, danach kannst du sofort neu antreten.'}
        </Text>

        {passed && unlockedBadges.length > 0 ? (
          <View style={styles.badgeBox}>
            <Text style={styles.badgeHeading}>Neues Abzeichen:</Text>
            {unlockedBadges.map((b) => (
              <Text key={b.id} style={styles.badgeLine}>
                {b.icon} {b.title} — {b.description}
              </Text>
            ))}
          </View>
        ) : null}

        {!passed && failedQuestions.length > 0 ? (
          <View style={styles.missedCard}>
            <Text style={styles.missedHeading}>Diese Aufgaben schauen wir uns jetzt an:</Text>
            {failedQuestions.map((fq) => (
              <View key={fq.id} style={styles.missedItem}>
                <Text style={styles.missedPrompt}>{fq.promptDe}</Text>
                <Text style={styles.missedAnswer}>Lösung: {fq.correctAnswer}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        {passed ? (
          <TactileButton
            title="Zurück zum Lernpfad"
            onPress={() => navigation.goBack()}
            variant="primary"
          />
        ) : (
          <TactileButton
            title="Fehler-Übungsrunde starten"
            onPress={() => {
              setMode('remediation');
              setPhase('intro');
            }}
            variant="danger"
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    minHeight: 0,
    backgroundColor: COLORS.surface,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 14,
  },
  introContent: {
    padding: 22,
    alignItems: 'center',
    gap: 14,
  },
  resultCenter: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
  },
  resultScroll: {
    padding: 22,
    alignItems: 'center',
    gap: 14,
  },
  bigIcon: {
    fontSize: 56,
    marginTop: 10,
  },
  title: {
    fontSize: 25,
    fontWeight: '900',
    color: COLORS.ink,
    textAlign: 'center',
  },
  scoreBig: {
    fontSize: 34,
    fontWeight: '900',
    color: COLORS.goldEdge,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 22,
  },
  rulesCard: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 16,
    gap: 10,
    marginTop: 6,
  },
  ruleLine: {
    fontSize: 14,
    color: COLORS.ink,
    lineHeight: 20,
  },
  bold: {
    fontWeight: '800',
  },
  missedCard: {
    width: '100%',
    backgroundColor: COLORS.dangerSoft,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderColor: COLORS.danger,
    padding: 14,
    gap: 10,
  },
  missedHeading: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.dangerEdge,
  },
  missedItem: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 10,
    gap: 3,
  },
  missedPrompt: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
  },
  missedAnswer: {
    fontSize: 13,
    color: COLORS.primaryEdge,
    fontWeight: '700',
  },
  badgeBox: {
    width: '100%',
    backgroundColor: COLORS.goldSoft,
    borderColor: COLORS.goldEdge,
    borderWidth: 1.5,
    borderRadius: RADII.lg,
    padding: 14,
    gap: 6,
  },
  badgeHeading: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
  badgeLine: {
    fontSize: 14,
    color: COLORS.ink,
  },
  footer: {
    padding: 16,
    backgroundColor: COLORS.white,
    borderTopWidth: 1.5,
    borderTopColor: COLORS.border,
  },
});
