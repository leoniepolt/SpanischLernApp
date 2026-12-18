import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AccentKeyboardBar } from '../components/AccentKeyboardBar';
import { AudioButton } from '../components/AudioButton';
import { ProgressHeader } from '../components/ProgressHeader';
import { TactileButton } from '../components/TactileButton';
import { getDialogueById } from '../data/curriculum';
import {
  cancelMicRecording,
  isMicRecordingSupported,
  playRecordedAudio,
  startMicRecording,
  stopMicRecording,
} from '../services/micRecorderService';
import {
  isLiveSpeechRecognitionAvailable,
  shouldAutoSpeakOnMount,
  speakSpanish,
  startSpanishListening,
  stopSpanishListening,
  stopSpeaking,
} from '../services/speechService';
import { useApp } from '../store/AppContext';
import { COLORS, RADII } from '../theme/colors';
import type { BadgeDefinition } from '../types/curriculum';
import type { RootStackParamList } from '../types/navigation';
import { normalizeSpanish } from '../utils/spanishMatch';

type DialogueRoute = RouteProp<RootStackParamList, 'Dialogue'>;

export const DialogueScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<DialogueRoute>();
  const {
    state,
    isSpeakingMuted,
    muteSpeakingFor15Min,
    completeDialogue,
  } = useApp();

  const dialogue = getDialogueById(route.params.dialogueId);

  const [visibleCount, setVisibleCount] = useState(1);
  const [userInput, setUserInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [micHint, setMicHint] = useState<string | null>(null);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [done, setDone] = useState(false);
  const [unlockedBadges, setUnlockedBadges] = useState<BadgeDefinition[]>([]);

  const activeTurn = dialogue?.turns[visibleCount - 1];

  useEffect(() => {
    if (
      activeTurn &&
      activeTurn.speaker === 'app' &&
      shouldAutoSpeakOnMount()
    ) {
      speakSpanish(activeTurn.textEs, state.preferSlowAudio);
    }
  }, [activeTurn, state.preferSlowAudio]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      stopSpanishListening();
      cancelMicRecording();
    };
  }, []);

  if (!dialogue) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text>Dialog nicht gefunden.</Text>
          <TactileButton title="Zurück" onPress={() => navigation.goBack()} />
        </View>
      </SafeAreaView>
    );
  }

  const advanceTurn = () => {
    cancelMicRecording();
    setIsRecording(false);
    setRecordedAudioUrl(null);
    setMicHint(null);
    setUserInput('');
    setFeedback(null);
    if (visibleCount < dialogue.turns.length) {
      setVisibleCount((c) => c + 1);
    } else {
      const res = completeDialogue(dialogue.id, 30);
      setUnlockedBadges(res.newlyUnlockedBadges);
      setDone(true);
    }
  };

  const checkUserTurn = (spokenOrTyped: string) => {
    if (!activeTurn || activeTurn.speaker !== 'user') return;
    const norm = normalizeSpanish(spokenOrTyped, false);
    if (!norm) return;

    const variants = [
      activeTurn.textEs,
      ...(activeTurn.acceptedVariants ?? []),
    ];

    const matched = variants.some((v) => {
      const vNorm = normalizeSpanish(v, false);
      return norm.includes(vNorm) || vNorm.includes(norm);
    });

    if (matched) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      setFeedback({
        ok: true,
        message: `Sehr gut! Natürliche Antwort: „${activeTurn.textEs}“`,
      });
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => {}
      );
      setFeedback({
        ok: false,
        message:
          activeTurn.tipDe ??
          `Versuch es noch einmal oder orientiere dich an: „${activeTurn.textEs}“`,
      });
    }
  };

  const toggleMic = async () => {
    if (!isLiveSpeechRecognitionAvailable() && isMicRecordingSupported()) {
      if (isRecording) {
        const res = await stopMicRecording();
        setIsRecording(false);
        if (res.audioUrl) {
          setRecordedAudioUrl(res.audioUrl);
          setMicHint(
            'Aufnahme gespeichert! Höre sie dir an und wähle/diktiere (🎙️) deine Antwort.'
          );
        }
        return;
      }
      setMicHint(null);
      setRecordedAudioUrl(null);
      const started = await startMicRecording(() => {});
      if (started.ok) {
        setIsRecording(true);
      } else {
        setMicHint(started.error ?? 'Mikrofon konnte nicht gestartet werden.');
        inputRef.current?.focus();
      }
      return;
    }

    if (isListening) {
      stopSpanishListening();
      setIsListening(false);
      return;
    }
    setMicHint(null);
    if (isLiveSpeechRecognitionAvailable()) {
      setIsListening(true);
      startSpanishListening({
        onTranscript: (txt) => setUserInput(txt),
        onError: (msg, shouldFocusFallback) => {
          setMicHint(msg);
          setIsListening(false);
          if (shouldFocusFallback) {
            inputRef.current?.focus();
          }
        },
        onEnd: () => setIsListening(false),
      });
    } else {
      setMicHint(
        'Nutze das Mikrofon (🎙️) auf der iPhone-Tastatur oder wähle einen Gesprächsimpuls oben.'
      );
      inputRef.current?.focus();
    }
  };

  if (done) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.summaryCenter}>
          <Text style={styles.emoji}>💬</Text>
          <Text style={styles.doneTitle}>Unterhaltung gemeistert!</Text>
          <Text style={styles.doneSub}>
            Du hast den Dialog „{dialogue.title}“ abgeschlossen (+30 XP).
          </Text>

          {unlockedBadges.length > 0 ? (
            <View style={styles.badgeBox}>
              <Text style={styles.badgeHeading}>Neues Abzeichen:</Text>
              {unlockedBadges.map((b) => (
                <Text key={b.id} style={styles.badgeLine}>
                  {b.icon} {b.title} — {b.description}
                </Text>
              ))}
            </View>
          ) : null}

          <TactileButton
            title="Zurück zum Lernpfad"
            onPress={() => navigation.goBack()}
            variant="primary"
            style={{ width: '100%' }}
          />
        </View>
      </SafeAreaView>
    );
  }

  const visibleTurns = dialogue.turns.slice(0, visibleCount);

  return (
    <SafeAreaView style={styles.safe}>
      <ProgressHeader
        progress={visibleCount / dialogue.turns.length}
        onClose={() => navigation.goBack()}
        badgeText="Unterhaltung"
        badgeTone="blue"
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.settingCard}>
          <Text style={styles.settingTitle}>{dialogue.title}</Text>
          <Text style={styles.settingDesc}>{dialogue.settingDe}</Text>
        </View>

        <View style={styles.chatList}>
          {visibleTurns.map((turn, idx) => {
            const isCurrent = idx === visibleTurns.length - 1;
            const isApp = turn.speaker === 'app';

            return (
              <View
                key={turn.id}
                style={[
                  styles.bubble,
                  isApp ? styles.appBubble : styles.userBubble,
                ]}
              >
                <Text style={styles.speakerName}>{turn.speakerName}</Text>

                {isApp || !isCurrent || feedback?.ok ? (
                  <>
                    <Text style={styles.bubbleEs}>{turn.textEs}</Text>
                    <Text style={styles.bubbleDe}>{turn.translationDe}</Text>
                    <View style={{ marginTop: 6 }}>
                      <AudioButton text={turn.textEs} compact />
                    </View>
                  </>
                ) : (
                  <View style={styles.goalBox}>
                    <Text style={styles.goalLabel}>Du bist dran:</Text>
                    <Text style={styles.goalDe}>{turn.goalDe}</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {activeTurn?.speaker === 'app' ? (
          <TactileButton
            title="Weiter im Gespräch"
            onPress={advanceTurn}
            variant="secondary"
          />
        ) : feedback?.ok ? (
          <View style={{ gap: 10 }}>
            <Text style={styles.okMsg}>{feedback.message}</Text>
            <TactileButton
              title={
                visibleCount < dialogue.turns.length
                  ? 'Antwort senden'
                  : 'Gespräch abschließen'
              }
              onPress={advanceTurn}
              variant="primary"
            />
          </View>
        ) : (
          <View style={styles.inputPanel}>
            {activeTurn?.suggestionChips ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsRow}
              >
                {activeTurn.suggestionChips.map((chip) => (
                  <Pressable
                    key={chip}
                    onPress={() => {
                      setUserInput(chip);
                      speakSpanish(chip, state.preferSlowAudio);
                    }}
                    style={styles.suggestionChip}
                  >
                    <Text style={styles.suggestionChipText}>{chip}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : null}

            <View style={styles.inputRow}>
              <TextInput
                ref={inputRef}
                value={userInput}
                onChangeText={setUserInput}
                placeholder={
                  isSpeakingMuted
                    ? 'Wähle einen Vorschlag oben oder antworte schriftlich…'
                    : 'Sprich (🎙️) oder antworte auf Spanisch…'
                }
                placeholderTextColor={COLORS.subtle}
                style={styles.textInput}
                autoCorrect={false}
              />
              {state.micEnabled && !isSpeakingMuted ? (
                <Pressable
                  onPress={toggleMic}
                  style={[
                    styles.smallMicBtn,
                    (isListening || isRecording) && { backgroundColor: COLORS.danger },
                  ]}
                >
                  <Ionicons
                    name={isListening || isRecording ? 'mic' : 'mic-outline'}
                    size={22}
                    color={COLORS.white}
                  />
                </Pressable>
              ) : null}
            </View>

            {recordedAudioUrl ? (
              <Pressable
                onPress={() => playRecordedAudio(recordedAudioUrl)}
                style={styles.selfPlayChip}
              >
                <Ionicons name="play-circle" size={18} color={COLORS.primaryEdge} />
                <Text style={styles.selfPlayChipText}>Eigene Aufnahme anhören</Text>
              </Pressable>
            ) : null}

            {micHint ? <Text style={styles.muteRowText}>{micHint}</Text> : null}

            {state.micEnabled && !isSpeakingMuted ? (
              <Pressable
                onPress={muteSpeakingFor15Min}
                style={styles.muteRow}
              >
                <Text style={styles.muteRowText}>
                  🎙️ Ich kann gerade nicht sprechen (15 Min. pausieren)
                </Text>
              </Pressable>
            ) : null}

            <AccentKeyboardBar
              onInsert={(ch) => setUserInput((prev) => prev + ch)}
            />

            {feedback && !feedback.ok ? (
              <Text style={styles.errMsg}>{feedback.message}</Text>
            ) : null}

            <TactileButton
              title="Antwort prüfen"
              onPress={() => checkUserTurn(userInput)}
              disabled={userInput.trim().length === 0}
              variant="primary"
            />
          </View>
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
  scroll: {
    padding: 16,
    gap: 14,
    paddingBottom: 24,
  },
  settingCard: {
    backgroundColor: COLORS.audioSoft,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderColor: COLORS.audio,
    padding: 14,
    gap: 4,
  },
  settingTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.ink,
  },
  settingDesc: {
    fontSize: 13,
    color: COLORS.ink,
    lineHeight: 19,
  },
  chatList: {
    gap: 12,
  },
  bubble: {
    borderRadius: RADII.lg,
    padding: 14,
    maxWidth: '90%',
    borderWidth: 1.5,
  },
  appBubble: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.white,
    borderColor: COLORS.border,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  speakerName: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.muted,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  bubbleEs: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
  },
  bubbleDe: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 3,
  },
  goalBox: {
    gap: 3,
  },
  goalLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryEdge,
  },
  goalDe: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
  },
  footer: {
    padding: 14,
    backgroundColor: COLORS.white,
    borderTopWidth: 1.5,
    borderTopColor: COLORS.border,
  },
  inputPanel: {
    gap: 8,
  },
  chipsRow: {
    gap: 8,
    paddingBottom: 2,
  },
  suggestionChip: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.borderDark,
    borderWidth: 1,
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  suggestionChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  textInput: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.borderDark,
    borderWidth: 1.5,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.ink,
    fontWeight: '600',
  },
  smallMicBtn: {
    width: 46,
    height: 46,
    borderRadius: RADII.md,
    backgroundColor: COLORS.streak,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selfPlayChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
    borderWidth: 1,
    borderRadius: RADII.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  selfPlayChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryEdge,
  },
  muteRow: {
    alignSelf: 'flex-start',
    paddingVertical: 2,
  },
  muteRowText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
  },
  okMsg: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primaryEdge,
  },
  errMsg: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.dangerEdge,
  },
  summaryCenter: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
  },
  emoji: {
    fontSize: 58,
  },
  doneTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.ink,
    textAlign: 'center',
  },
  doneSub: {
    fontSize: 15,
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 22,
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
});
