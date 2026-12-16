import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ExerciseRenderer,
  type ExerciseResultPayload,
} from '../components/ExerciseRenderer';
import { ProgressHeader } from '../components/ProgressHeader';
import { TactileButton } from '../components/TactileButton';
import { ALL_LESSONS, getVocabById } from '../data/curriculum';
import { useApp, type VocabExerciseOutcome } from '../store/AppContext';
import { COLORS } from '../theme/colors';
import type { SentenceExercise } from '../types/curriculum';
import type { RootStackParamList } from '../types/navigation';
import { getDueVocabIds } from '../utils/progression';

type ReviewRoute = RouteProp<RootStackParamList, 'Review'>;

export const ReviewScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<ReviewRoute>();
  const { state, recordSrsReview, recordPronunciationPractice } = useApp();

  const isPronunciation = route.params.mode === 'pronunciation';

  const exercises: SentenceExercise[] = useMemo(() => {
    const learnedIds = Object.keys(state.vocabProgress);
    const dueIds = getDueVocabIds(state);
    const priorityIds = dueIds.length > 0 ? dueIds : learnedIds;

    if (isPronunciation) {
      return priorityIds.slice(0, 5).map((vocabId, idx) => {
        const vocab = getVocabById(vocabId);
        return {
          id: `pron-review-${vocabId}-${idx}`,
          lessonId: 'review-pron',
          vocabId,
          type: 'pronounce',
          promptDe: `Sprich diesen Beispielsatz zu „${vocab?.es ?? ''}“:`,
          sentenceEs: vocab?.exampleEs ?? '',
          correctAnswer: vocab?.exampleEs ?? '',
          explanationDe: vocab?.grammarNote ?? '',
        };
      });
    }

    const allLessonExercises = ALL_LESSONS.flatMap((l) => l.exercises);
    const matched = allLessonExercises.filter(
      (ex) => priorityIds.includes(ex.vocabId) && ex.type !== 'pronounce'
    );
    return matched.slice(0, 6);
  }, [isPronunciation, state]);

  const [index, setIndex] = useState(0);
  const [outcomes, setOutcomes] = useState<VocabExerciseOutcome[]>([]);
  const [done, setDone] = useState(false);

  if (exercises.length === 0) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.title}>Noch keine Aufgaben bereit</Text>
          <Text style={styles.sub}>
            Schließe zuerst deine erste Lektion auf dem Lernpfad ab.
          </Text>
          <TactileButton title="Zurück" onPress={() => navigation.goBack()} />
        </View>
      </SafeAreaView>
    );
  }

  const handleNext = (res: ExerciseResultPayload) => {
    const current = exercises[index];
    const nextOutcomes: VocabExerciseOutcome[] = [
      ...outcomes,
      {
        vocabId: current.vocabId,
        isCorrect: res.isCorrect,
        pronunciationScore: res.pronunciationScore,
      },
    ];
    setOutcomes(nextOutcomes);

    if (index + 1 < exercises.length) {
      setIndex((i) => i + 1);
    } else {
      const xp = 15 + nextOutcomes.filter((o) => o.isCorrect).length * 3;
      if (isPronunciation) {
        recordPronunciationPractice(nextOutcomes, xp);
      } else {
        recordSrsReview(nextOutcomes, xp);
      }
      setDone(true);
    }
  };

  if (done) {
    const correctCount = outcomes.filter((o) => o.isCorrect).length;
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.emoji}>{isPronunciation ? '🎙️' : '🧠'}</Text>
          <Text style={styles.title}>
            {isPronunciation
              ? 'Aussprache-Training beendet!'
              : 'Wiederholung abgeschlossen!'}
          </Text>
          <Text style={styles.sub}>
            {correctCount} von {outcomes.length} Aufgaben sicher gemeistert.
          </Text>
          <TactileButton
            title="Fertig"
            onPress={() => navigation.goBack()}
            variant="primary"
            style={{ width: '100%' }}
          />
        </View>
      </SafeAreaView>
    );
  }

  const current = exercises[index];
  return (
    <SafeAreaView style={styles.safe}>
      <ProgressHeader
        progress={index / exercises.length}
        onClose={() => navigation.goBack()}
        badgeText={isPronunciation ? 'Aussprache' : 'SRS-Training'}
        badgeTone={isPronunciation ? 'blue' : 'green'}
      />
      <ExerciseRenderer
        key={`${current.id}-${index}`}
        exercise={current}
        onNext={handleNext}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 14,
  },
  emoji: {
    fontSize: 54,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.ink,
    textAlign: 'center',
  },
  sub: {
    fontSize: 15,
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 22,
  },
});
