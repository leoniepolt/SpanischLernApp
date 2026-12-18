import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AudioButton } from '../components/AudioButton';
import {
  ExerciseRenderer,
  type ExerciseResultPayload,
} from '../components/ExerciseRenderer';
import { ProgressHeader } from '../components/ProgressHeader';
import { TactileButton } from '../components/TactileButton';
import { getLessonById, getVocabById } from '../data/curriculum';
import {
  shouldAutoSpeakOnMount,
  speakSpanish,
  stopSpeaking,
} from '../services/speechService';
import {
  useApp,
  type LessonCompletionSummary,
  type VocabExerciseOutcome,
} from '../store/AppContext';
import { COLORS, RADII } from '../theme/colors';
import type { SentenceExercise, VocabItem } from '../types/curriculum';
import type { RootStackParamList } from '../types/navigation';

type LessonRoute = RouteProp<RootStackParamList, 'Lesson'>;

export const LessonScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<LessonRoute>();
  const { state, completeLesson } = useApp();

  const lesson = getLessonById(route.params.lessonId);
  const vocabList: VocabItem[] = useMemo(() => {
    if (!lesson) return [];
    return lesson.vocabIds
      .map((id) => getVocabById(id))
      .filter((v): v is VocabItem => Boolean(v));
  }, [lesson]);

  const [stage, setStage] = useState<'intro' | 'exercises' | 'summary'>('intro');
  const [introIndex, setIntroIndex] = useState(0);

  const [queue, setQueue] = useState<SentenceExercise[]>(() =>
    lesson ? [...lesson.exercises] : []
  );
  const [queueIndex, setQueueIndex] = useState(0);
  const [outcomes, setOutcomes] = useState<VocabExerciseOutcome[]>([]);
  const [didPronunciation, setDidPronunciation] = useState(false);
  const [summary, setSummary] = useState<LessonCompletionSummary | null>(null);

  useEffect(() => {
    if (
      stage === 'intro' &&
      vocabList[introIndex] &&
      shouldAutoSpeakOnMount()
    ) {
      speakSpanish(vocabList[introIndex].exampleEs, state.preferSlowAudio);
    }
  }, [stage, introIndex, vocabList, state.preferSlowAudio]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  if (!lesson) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.errorText}>Lektion nicht gefunden.</Text>
          <TactileButton title="Zurück" onPress={() => navigation.goBack()} />
        </View>
      </SafeAreaView>
    );
  }

  const totalSteps = vocabList.length + queue.length;
  const completedSteps =
    stage === 'intro'
      ? introIndex
      : stage === 'exercises'
        ? vocabList.length + queueIndex
        : totalSteps;

  const handleNextIntro = () => {
    if (introIndex + 1 < vocabList.length) {
      setIntroIndex((i) => i + 1);
    } else {
      setStage('exercises');
    }
  };

  const handleExerciseNext = (result: ExerciseResultPayload) => {
    const current = queue[queueIndex];
    const nextOutcomes: VocabExerciseOutcome[] = [
      ...outcomes,
      {
        vocabId: current.vocabId,
        isCorrect: result.isCorrect,
        pronunciationScore: result.pronunciationScore,
      },
    ];
    setOutcomes(nextOutcomes);

    const usedMic =
      didPronunciation ||
      (current.type === 'pronounce' && state.micEnabled);
    setDidPronunciation(usedMic);

    // Re-queue missed exercises once so learners master them before finishing
    const updatedQueue = !result.isCorrect ? [...queue, current] : queue;
    if (!result.isCorrect) {
      setQueue(updatedQueue);
    }

    if (queueIndex + 1 < updatedQueue.length) {
      setQueueIndex((i) => i + 1);
    } else {
      const correctCount = nextOutcomes.filter((o) => o.isCorrect).length;
      const xp = 20 + correctCount * 3;
      const res = completeLesson(
        lesson.id,
        lesson.vocabIds,
        nextOutcomes,
        xp,
        usedMic
      );
      setSummary(res);
      setStage('summary');
    }
  };

  if (stage === 'intro') {
    const item = vocabList[introIndex];
    return (
      <SafeAreaView style={styles.safe}>
        <ProgressHeader
          progress={totalSteps === 0 ? 0 : completedSteps / totalSteps}
          onClose={() => navigation.goBack()}
          badgeText={`Wort ${introIndex + 1}/${vocabList.length}`}
          badgeTone="blue"
        />

        <ScrollView contentContainerStyle={styles.introContent}>
          <Text style={styles.stageTag}>Neue Vokabel im Satzkontext</Text>

          <View style={styles.vocabCard}>
            <View style={styles.wordTypePill}>
              <Text style={styles.wordTypeText}>{item.wordType}</Text>
            </View>
            <Text style={styles.vocabEs}>{item.es}</Text>
            <Text style={styles.vocabDe}>{item.de}</Text>

            <View style={styles.divider} />

            <Text style={styles.exampleLabel}>Beispielsatz:</Text>
            <Text style={styles.exampleEs}>{item.exampleEs}</Text>
            <Text style={styles.exampleDe}>{item.exampleDe}</Text>

            <View style={styles.audioRow}>
              <AudioButton text={item.exampleEs} label="Satz anhören" showSlow />
            </View>
          </View>

          <View style={styles.tipCard}>
            <Text style={styles.tipTitle}>💡 Warum ist das so?</Text>
            <Text style={styles.tipBody}>{item.grammarNote}</Text>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TactileButton
            title={
              introIndex + 1 < vocabList.length
                ? 'Nächste Vokabel'
                : 'Jetzt in Sätzen üben!'
            }
            onPress={handleNextIntro}
            variant="primary"
          />
        </View>
      </SafeAreaView>
    );
  }

  if (stage === 'exercises') {
    const currentExercise = queue[queueIndex];
    return (
      <SafeAreaView style={styles.safe}>
        <ProgressHeader
          progress={totalSteps === 0 ? 1 : completedSteps / totalSteps}
          onClose={() => navigation.goBack()}
          badgeText="Übung"
          badgeTone="green"
        />
        <ExerciseRenderer
          key={`${currentExercise.id}-${queueIndex}`}
          exercise={currentExercise}
          onNext={handleExerciseNext}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.summaryContent}>
        <Text style={styles.celebrateEmoji}>🎉</Text>
        <Text style={styles.summaryTitle}>¡Enhorabuena!</Text>
        <Text style={styles.summarySubtitle}>
          Lektion „{lesson.title}“ abgeschlossen
        </Text>

        <View style={styles.statsRow}>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryNum}>+{summary?.xpEarned ?? 20}</Text>
            <Text style={styles.summaryLabel}>XP gesammelt</Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryNum}>
              +{summary?.newVocabCount ?? 0}
            </Text>
            <Text style={styles.summaryLabel}>Neue Wörter heute</Text>
          </View>
        </View>

        {summary?.goalJustCompletedToday ? (
          <View style={styles.streakBanner}>
            <Text style={styles.streakBannerTitle}>
              🔥 Tagesziel erreicht &amp; Streak gesichert!
            </Text>
            <Text style={styles.streakBannerSub}>
              Du hast heute dein volles Lernziel von {state.dailyGoal} neuen Vokabeln geschafft.
            </Text>
          </View>
        ) : null}

        {summary && summary.newlyUnlockedBadges.length > 0 ? (
          <View style={styles.badgeBox}>
            <Text style={styles.badgeHeading}>Neuer Erfolg freigeschaltet!</Text>
            {summary.newlyUnlockedBadges.map((b) => (
              <View key={b.id} style={styles.badgeRow}>
                <Text style={styles.badgeIcon}>{b.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.badgeTitle}>{b.title}</Text>
                  <Text style={styles.badgeDesc}>{b.description}</Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <TactileButton
          title="Zurück zum Lernpfad"
          onPress={() => navigation.goBack()}
          variant="primary"
        />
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
    gap: 16,
  },
  errorText: {
    fontSize: 16,
    color: COLORS.muted,
  },
  introContent: {
    padding: 18,
    gap: 14,
  },
  stageTag: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.audioEdge,
    textTransform: 'uppercase',
  },
  vocabCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.xl,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 20,
    gap: 8,
  },
  wordTypePill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  wordTypeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
  },
  vocabEs: {
    fontSize: 30,
    fontWeight: '900',
    color: COLORS.ink,
    marginTop: 4,
  },
  vocabDe: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primaryEdge,
  },
  divider: {
    height: 1.5,
    backgroundColor: COLORS.border,
    marginVertical: 10,
  },
  exampleLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.muted,
    textTransform: 'uppercase',
  },
  exampleEs: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.ink,
    lineHeight: 26,
  },
  exampleDe: {
    fontSize: 15,
    color: COLORS.muted,
  },
  audioRow: {
    marginTop: 8,
  },
  tipCard: {
    backgroundColor: COLORS.goldSoft,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderColor: COLORS.gold,
    padding: 15,
    gap: 4,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
  tipBody: {
    fontSize: 14,
    color: COLORS.ink,
    lineHeight: 20,
  },
  footer: {
    padding: 16,
    backgroundColor: COLORS.white,
    borderTopWidth: 1.5,
    borderTopColor: COLORS.border,
  },
  summaryContent: {
    padding: 24,
    alignItems: 'center',
    gap: 14,
  },
  celebrateEmoji: {
    fontSize: 56,
    marginTop: 12,
  },
  summaryTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.ink,
  },
  summarySubtitle: {
    fontSize: 16,
    color: COLORS.muted,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginTop: 8,
  },
  summaryBox: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 16,
    alignItems: 'center',
    gap: 4,
  },
  summaryNum: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.primaryEdge,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
  },
  streakBanner: {
    width: '100%',
    backgroundColor: COLORS.streakSoft,
    borderColor: COLORS.streak,
    borderWidth: 1.5,
    borderRadius: RADII.lg,
    padding: 16,
    gap: 4,
  },
  streakBannerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.streak,
  },
  streakBannerSub: {
    fontSize: 14,
    color: COLORS.ink,
    lineHeight: 20,
  },
  badgeBox: {
    width: '100%',
    backgroundColor: COLORS.goldSoft,
    borderColor: COLORS.goldEdge,
    borderWidth: 1.5,
    borderRadius: RADII.lg,
    padding: 16,
    gap: 10,
  },
  badgeHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  badgeIcon: {
    fontSize: 28,
  },
  badgeTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  badgeDesc: {
    fontSize: 13,
    color: COLORS.muted,
  },
});
