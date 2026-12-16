import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  isLiveSpeechRecognitionAvailable,
  speakSpanish,
  startSpanishListening,
  stopSpanishListening,
} from '../services/speechService';
import { useApp } from '../store/AppContext';
import { COLORS, RADII } from '../theme/colors';
import type { SentenceExercise } from '../types/curriculum';
import {
  checkWrittenAnswer,
  evaluatePronunciation,
  type PronunciationEvaluation,
} from '../utils/spanishMatch';
import { AccentKeyboardBar } from './AccentKeyboardBar';
import { AudioButton } from './AudioButton';
import { TactileButton } from './TactileButton';

export interface ExerciseResultPayload {
  isCorrect: boolean;
  pronunciationScore?: number;
}

interface ExerciseRendererProps {
  exercise: SentenceExercise;
  examMode?: boolean;
  onNext: (result: ExerciseResultPayload) => void;
}

function shuffleWords(items: string[], seedStr: string): string[] {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) % 9973;
  }
  for (let i = arr.length - 1; i > 0; i -= 1) {
    seed = (seed * 73 + 19) % 9973;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const ExerciseRenderer: React.FC<ExerciseRendererProps> = ({
  exercise,
  examMode = false,
  onNext,
}) => {
  const { state } = useApp();

  // Shared answer state
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [textAnswer, setTextAnswer] = useState('');
  const [spokenText, setSpokenText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [micHint, setMicHint] = useState<string | null>(null);

  // Feedback state
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [accentWarning, setAccentWarning] = useState(false);
  const [pronEval, setPronEval] = useState<PronunciationEvaluation | null>(null);

  const shuffledBank = useMemo(() => {
    if (exercise.type !== 'word_bank') return [];
    return shuffleWords(exercise.options ?? [], exercise.id);
  }, [exercise]);

  useEffect(() => {
    setSelectedIndices([]);
    setSelectedOption(null);
    setTextAnswer('');
    setSpokenText('');
    setIsListening(false);
    setMicHint(null);
    setChecked(false);
    setIsCorrect(false);
    setAccentWarning(false);
    setPronEval(null);
    stopSpanishListening();

    if (exercise.type === 'listen' && exercise.sentenceEs) {
      speakSpanish(exercise.sentenceEs, state.preferSlowAudio);
    }
    return () => {
      stopSpanishListening();
    };
  }, [exercise.id, exercise.sentenceEs, exercise.type, state.preferSlowAudio]);

  const canCheck = useMemo(() => {
    if (checked) return false;
    switch (exercise.type) {
      case 'word_bank':
        return selectedIndices.length > 0;
      case 'cloze':
      case 'listen':
        return selectedOption !== null;
      case 'translate':
        return textAnswer.trim().length > 0;
      case 'pronounce':
        return !state.micEnabled || spokenText.trim().length > 0;
    }
  }, [checked, exercise.type, selectedIndices.length, selectedOption, textAnswer, spokenText, state.micEnabled]);

  const handleCheck = () => {
    let correct = false;
    let accentWarn = false;
    let pronunciationResult: PronunciationEvaluation | null = null;

    if (exercise.type === 'word_bank') {
      const built = selectedIndices.map((idx) => shuffledBank[idx]).join(' ');
      const accepted = [exercise.correctAnswer, ...(exercise.acceptedAnswers ?? [])];
      const res = checkWrittenAnswer(built, accepted);
      correct = res.isCorrect;
      accentWarn = res.accentWarning;
    } else if (exercise.type === 'cloze' || exercise.type === 'listen') {
      correct = selectedOption === exercise.correctAnswer;
    } else if (exercise.type === 'translate') {
      const accepted = [exercise.correctAnswer, ...(exercise.acceptedAnswers ?? [])];
      const res = checkWrittenAnswer(textAnswer, accepted);
      correct = res.isCorrect;
      accentWarn = res.accentWarning;
    } else if (exercise.type === 'pronounce') {
      if (!state.micEnabled) {
        correct = true;
      } else {
        const target = exercise.sentenceEs ?? exercise.correctAnswer;
        pronunciationResult = evaluatePronunciation(spokenText, target);
        correct = pronunciationResult.passed;
      }
    }

    if (examMode) {
      Haptics.selectionAsync().catch(() => {});
      onNext({
        isCorrect: correct,
        pronunciationScore: pronunciationResult?.accuracyPercent,
      });
      return;
    }

    setChecked(true);
    setIsCorrect(correct);
    setAccentWarning(accentWarn);
    setPronEval(pronunciationResult);

    if (correct) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    }
  };

  const handleContinue = () => {
    onNext({
      isCorrect,
      pronunciationScore: pronEval?.accuracyPercent,
    });
  };

  const toggleMic = () => {
    if (isListening) {
      stopSpanishListening();
      setIsListening(false);
      return;
    }
    setMicHint(null);
    if (isLiveSpeechRecognitionAvailable()) {
      setIsListening(true);
      startSpanishListening({
        onTranscript: (text) => setSpokenText(text),
        onError: (msg) => {
          setMicHint(msg);
          setIsListening(false);
        },
        onEnd: () => setIsListening(false),
      });
    } else {
      setMicHint(
        'Tippe unten ins Feld und nutze die iPhone-Diktierfunktion (🎙️ auf der spanischen/deutschen Tastatur) oder tippe den gesprochenen Satz kurz ein.'
      );
    }
  };

  const typeLabel =
    exercise.type === 'word_bank'
      ? 'Satzbau'
      : exercise.type === 'cloze'
        ? 'Lückentext im Kontext'
        : exercise.type === 'translate'
          ? 'Satz übersetzen'
          : exercise.type === 'listen'
            ? 'Hörverständnis'
            : 'Aussprache (Mikrofon)';

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.typePill}>
          <Text style={styles.typePillText}>{typeLabel}</Text>
        </View>

        <Text style={styles.prompt}>{exercise.promptDe}</Text>

        {/* WORD BANK */}
        {exercise.type === 'word_bank' ? (
          <View style={styles.block}>
            <View style={styles.answerTray}>
              {selectedIndices.length === 0 ? (
                <Text style={styles.trayPlaceholder}>
                  Tippe die Wörter unten in der richtigen Reihenfolge an…
                </Text>
              ) : (
                selectedIndices.map((idx, pos) => (
                  <Pressable
                    key={`${idx}-${pos}`}
                    disabled={checked}
                    onPress={() =>
                      setSelectedIndices((prev) => prev.filter((_, i) => i !== pos))
                    }
                    style={styles.wordTileSelected}
                  >
                    <Text style={styles.wordTileText}>{shuffledBank[idx]}</Text>
                  </Pressable>
                ))
              )}
            </View>

            <View style={styles.wordBankGrid}>
              {shuffledBank.map((word, idx) => {
                const used = selectedIndices.includes(idx);
                return (
                  <Pressable
                    key={`${word}-${idx}`}
                    disabled={used || checked}
                    onPress={() => setSelectedIndices((prev) => [...prev, idx])}
                    style={[styles.wordTile, used && styles.wordTileUsed]}
                  >
                    <Text
                      style={[
                        styles.wordTileText,
                        used && styles.wordTileTextUsed,
                      ]}
                    >
                      {word}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* CLOZE */}
        {exercise.type === 'cloze' ? (
          <View style={styles.block}>
            <View style={styles.sentenceCard}>
              <Text style={styles.sentenceEs}>
                {(exercise.sentenceEs ?? '').replace(
                  '___',
                  selectedOption ? `[ ${selectedOption} ]` : '______'
                )}
              </Text>
              {exercise.sentenceEs && !examMode ? (
                <AudioButton
                  text={exercise.sentenceEs.replace(
                    '___',
                    selectedOption ?? exercise.correctAnswer
                  )}
                  compact
                />
              ) : null}
            </View>

            <View style={styles.optionsList}>
              {(exercise.options ?? []).map((opt) => {
                const active = selectedOption === opt;
                return (
                  <Pressable
                    key={opt}
                    disabled={checked}
                    onPress={() => setSelectedOption(opt)}
                    style={[styles.optionCard, active && styles.optionCardActive]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        active && styles.optionTextActive,
                      ]}
                    >
                      {opt}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* LISTEN */}
        {exercise.type === 'listen' ? (
          <View style={styles.block}>
            <View style={styles.listenBox}>
              <AudioButton
                text={exercise.sentenceEs ?? ''}
                label="Satz abspielen"
                showSlow
              />
            </View>

            <View style={styles.optionsList}>
              {(exercise.options ?? []).map((opt) => {
                const active = selectedOption === opt;
                return (
                  <Pressable
                    key={opt}
                    disabled={checked}
                    onPress={() => setSelectedOption(opt)}
                    style={[styles.optionCard, active && styles.optionCardActive]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        active && styles.optionTextActive,
                      ]}
                    >
                      {opt}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* TRANSLATE */}
        {exercise.type === 'translate' ? (
          <View style={styles.block}>
            <TextInput
              value={textAnswer}
              onChangeText={setTextAnswer}
              editable={!checked}
              placeholder="Schreibe den spanischen Satz…"
              placeholderTextColor={COLORS.subtle}
              autoCapitalize="sentences"
              autoCorrect={false}
              style={styles.textInput}
            />
            <AccentKeyboardBar
              onInsert={(ch) => setTextAnswer((prev) => prev + ch)}
            />
          </View>
        ) : null}

        {/* PRONOUNCE */}
        {exercise.type === 'pronounce' ? (
          <View style={styles.block}>
            <View style={styles.sentenceCard}>
              <Text style={styles.sentenceEs}>
                {exercise.sentenceEs ?? exercise.correctAnswer}
              </Text>
              <AudioButton
                text={exercise.sentenceEs ?? exercise.correctAnswer}
                label="Anhören"
                showSlow
              />
            </View>

            {state.micEnabled ? (
              <View style={styles.micSection}>
                <Pressable
                  disabled={checked}
                  onPress={toggleMic}
                  style={[
                    styles.micButton,
                    isListening && styles.micButtonListening,
                  ]}
                >
                  <Ionicons
                    name={isListening ? 'mic' : 'mic-outline'}
                    size={30}
                    color={COLORS.white}
                  />
                  <Text style={styles.micButtonText}>
                    {isListening ? 'Aufnahme läuft… (Tippen zum Stoppen)' : 'Jetzt sprechen'}
                  </Text>
                </Pressable>

                {micHint ? <Text style={styles.micHint}>{micHint}</Text> : null}

                <TextInput
                  value={spokenText}
                  onChangeText={setSpokenText}
                  editable={!checked}
                  placeholder="Erkannter Text / iPhone-Diktat (🎙️)…"
                  placeholderTextColor={COLORS.subtle}
                  autoCapitalize="sentences"
                  autoCorrect={false}
                  style={styles.textInput}
                />

                {pronEval ? (
                  <View style={styles.pronResultBox}>
                    <Text style={styles.pronScoreText}>
                      Aussprache-Treffer: {pronEval.accuracyPercent} %
                    </Text>
                    <View style={styles.wordChipRow}>
                      {pronEval.wordResults.map((w, idx) => (
                        <View
                          key={`${w.word}-${idx}`}
                          style={[
                            styles.pronWordChip,
                            w.matched
                              ? styles.pronWordMatched
                              : styles.pronWordMissed,
                          ]}
                        >
                          <Text
                            style={[
                              styles.pronWordText,
                              {
                                color: w.matched
                                  ? COLORS.primaryEdge
                                  : COLORS.dangerEdge,
                              },
                            ]}
                          >
                            {w.word}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ) : null}
              </View>
            ) : (
              <View style={styles.micDisabledBox}>
                <Text style={styles.micHint}>
                  Mikrofon-Übungen sind in deinem Profil pausiert. Hör dir den Satz oben an und tippe auf „Prüfen“, um fortzufahren.
                </Text>
              </View>
            )}
          </View>
        ) : null}
      </ScrollView>

      {/* BOTTOM ACTION / FEEDBACK BAR */}
      <View
        style={[
          styles.footer,
          checked && (isCorrect ? styles.footerCorrect : styles.footerWrong),
        ]}
      >
        {checked ? (
          <View style={styles.feedbackBlock}>
            <View style={styles.feedbackHeader}>
              <Ionicons
                name={isCorrect ? 'checkmark-circle' : 'close-circle'}
                size={24}
                color={isCorrect ? COLORS.primaryEdge : COLORS.dangerEdge}
              />
              <Text
                style={[
                  styles.feedbackTitle,
                  { color: isCorrect ? COLORS.primaryEdge : COLORS.dangerEdge },
                ]}
              >
                {isCorrect ? '¡Muy bien! Richtig!' : 'Noch nicht ganz richtig'}
              </Text>
            </View>

            {accentWarning ? (
              <Text style={styles.accentNotice}>
                Hinweis: Achte auf den Akzent ({exercise.correctAnswer}).
              </Text>
            ) : null}

            {!isCorrect ? (
              <Text style={styles.correctReveal}>
                Richtige Antwort: {exercise.correctAnswer}
              </Text>
            ) : null}

            <Text style={styles.explanation}>{exercise.explanationDe}</Text>

            <TactileButton
              title="Weiter"
              onPress={handleContinue}
              variant={isCorrect ? 'primary' : 'danger'}
            />
          </View>
        ) : (
          <TactileButton
            title={examMode ? 'Antwort abgeben' : 'Prüfen'}
            onPress={handleCheck}
            disabled={!canCheck}
            variant={examMode ? 'gold' : 'primary'}
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 32,
  },
  typePill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.purpleSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    marginBottom: 10,
  },
  typePillText: {
    color: COLORS.purple,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  prompt: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.ink,
    marginBottom: 18,
    lineHeight: 28,
  },
  block: {
    gap: 14,
  },
  answerTray: {
    minHeight: 74,
    backgroundColor: COLORS.white,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  trayPlaceholder: {
    color: COLORS.subtle,
    fontSize: 14,
  },
  wordBankGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 6,
  },
  wordTile: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.borderDark,
    borderWidth: 1.5,
    borderBottomWidth: 4,
    borderRadius: RADII.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  wordTileSelected: {
    backgroundColor: COLORS.audioSoft,
    borderColor: COLORS.audio,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  wordTileUsed: {
    backgroundColor: COLORS.border,
    borderColor: COLORS.border,
    borderBottomWidth: 1.5,
  },
  wordTileText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.ink,
  },
  wordTileTextUsed: {
    color: 'transparent',
  },
  sentenceCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 16,
    gap: 12,
  },
  sentenceEs: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.ink,
    lineHeight: 28,
  },
  listenBox: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 18,
    alignItems: 'center',
  },
  optionsList: {
    gap: 10,
  },
  optionCard: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.borderDark,
    borderWidth: 1.5,
    borderBottomWidth: 4,
    borderRadius: RADII.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  optionCardActive: {
    backgroundColor: COLORS.audioSoft,
    borderColor: COLORS.audio,
  },
  optionText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.ink,
  },
  optionTextActive: {
    color: COLORS.audioEdge,
  },
  textInput: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.borderDark,
    borderWidth: 1.5,
    borderRadius: RADII.md,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 17,
    color: COLORS.ink,
    fontWeight: '600',
  },
  micSection: {
    gap: 12,
  },
  micButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: COLORS.streak,
    borderColor: '#D44D1C',
    borderWidth: 1.5,
    borderBottomWidth: 5,
    borderRadius: RADII.lg,
    paddingVertical: 15,
    paddingHorizontal: 18,
  },
  micButtonListening: {
    backgroundColor: COLORS.danger,
    borderColor: COLORS.dangerEdge,
  },
  micButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
  },
  micHint: {
    fontSize: 13,
    color: COLORS.muted,
    lineHeight: 19,
  },
  micDisabledBox: {
    backgroundColor: COLORS.white,
    padding: 14,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pronResultBox: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 8,
  },
  pronScoreText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
  wordChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pronWordChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.sm,
  },
  pronWordMatched: {
    backgroundColor: COLORS.primarySoft,
  },
  pronWordMissed: {
    backgroundColor: COLORS.dangerSoft,
  },
  pronWordText: {
    fontSize: 14,
    fontWeight: '700',
  },
  footer: {
    padding: 16,
    backgroundColor: COLORS.white,
    borderTopWidth: 1.5,
    borderTopColor: COLORS.border,
  },
  footerCorrect: {
    backgroundColor: COLORS.primarySoft,
    borderTopColor: COLORS.primary,
  },
  footerWrong: {
    backgroundColor: COLORS.dangerSoft,
    borderTopColor: COLORS.danger,
  },
  feedbackBlock: {
    gap: 8,
  },
  feedbackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  feedbackTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  accentNotice: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.goldEdge,
  },
  correctReveal: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  explanation: {
    fontSize: 14,
    color: COLORS.ink,
    lineHeight: 20,
    marginBottom: 4,
  },
});
