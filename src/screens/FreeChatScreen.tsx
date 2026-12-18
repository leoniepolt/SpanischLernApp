import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import {
  evaluateFreeChatTurn,
  FREE_CHAT_SCENARIOS,
  type ChatMessage,
} from '../services/conversationEngine';
import {
  cancelMicRecording,
  isMicRecordingSupported,
  playRecordedAudio,
  startMicRecording,
  stopMicRecording,
} from '../services/micRecorderService';
import {
  isLiveSpeechRecognitionAvailable,
  speakSpanish,
  startSpanishListening,
  stopSpanishListening,
  stopSpeaking,
} from '../services/speechService';
import { useApp } from '../store/AppContext';
import { COLORS, RADII } from '../theme/colors';
import type { BadgeDefinition } from '../types/curriculum';
import type { RootStackParamList } from '../types/navigation';

type FreeChatRoute = RouteProp<RootStackParamList, 'FreeChat'>;

export const FreeChatScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<FreeChatRoute>();
  const { state, isSpeakingMuted, recordFreeChatSession } = useApp();

  const initialId =
    route.params?.scenarioId ?? FREE_CHAT_SCENARIOS[0].id;
  const [scenarioId, setScenarioId] = useState(initialId);
  const scenario =
    FREE_CHAT_SCENARIOS.find((s) => s.id === scenarioId) ??
    FREE_CHAT_SCENARIOS[0];

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'init-0',
      sender: 'tutor',
      textEs: scenario.openingEs,
      translationDe: scenario.openingDe,
    },
  ]);
  const [chips, setChips] = useState<string[]>(scenario.starterChips);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [micHint, setMicHint] = useState<string | null>(null);
  const [pendingCorrection, setPendingCorrection] = useState<{
    spokenEs: string;
    correctionDe: string;
    correctedSentenceEs: string;
  } | null>(null);
  const [done, setDone] = useState(false);
  const [unlockedBadges, setUnlockedBadges] = useState<BadgeDefinition[]>([]);

  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    return () => {
      stopSpeaking();
      stopSpanishListening();
      cancelMicRecording();
    };
  }, []);

  const switchScenario = (nextId: string) => {
    const next =
      FREE_CHAT_SCENARIOS.find((s) => s.id === nextId) ??
      FREE_CHAT_SCENARIOS[0];
    setScenarioId(next.id);
    setMessages([
      {
        id: `init-${next.id}`,
        sender: 'tutor',
        textEs: next.openingEs,
        translationDe: next.openingDe,
      },
    ]);
    setChips(next.starterChips);
    setInputText('');
    setRecordedUrl(null);
    setMicHint(null);
    setPendingCorrection(null);
  };

  const userTurnsCount = messages.filter((m) => m.sender === 'user').length;

  const handleSend = async (payload?: {
    text?: string;
    audioBase64?: string;
    audioMimeType?: string;
  }) => {
    const text = (payload?.text ?? inputText).trim();
    const audioBase64 = payload?.audioBase64;
    if ((!text && !audioBase64) || isSending) return;

    setMicHint(null);
    setIsSending(true);

    const res = await evaluateFreeChatTurn(
      scenarioId,
      messages,
      { text, audioBase64, audioMimeType: payload?.audioMimeType },
      state.geminiApiKey,
      pendingCorrection
    );

    if (!res.accepted) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => {}
      );
      setPendingCorrection({
        spokenEs: res.userTranscriptEs || text,
        correctionDe:
          res.correctionDe ??
          'Bitte sprich den korrigierten Satz noch einmal auf Spanisch.',
        correctedSentenceEs:
          res.correctedSentenceEs ?? 'Quiero un café, por favor.',
      });
      if (res.suggestionChips.length > 0) {
        setChips(res.suggestionChips);
      }
      setInputText('');
      setIsSending(false);
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    setPendingCorrection(null);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      textEs: res.userTranscriptEs || text,
    };
    const tutorMsg: ChatMessage = {
      id: `t-${Date.now() + 1}`,
      sender: 'tutor',
      textEs: res.replyEs ?? '¡Muy bien!',
      translationDe: res.replyDe,
    };

    setMessages((prev) => [...prev, userMsg, tutorMsg]);
    setChips(res.suggestionChips);
    setInputText('');
    setRecordedUrl(null);
    setIsSending(false);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
  };

  const toggleMic = async () => {
    const hasGeminiKey = state.geminiApiKey.trim().length > 0;

    // Mode 1: Direct voice recording -> Gemini Audio Transcription & Coaching
    if (hasGeminiKey && isMicRecordingSupported()) {
      if (isRecording) {
        const res = await stopMicRecording();
        setIsRecording(false);
        setMicLevel(0);
        if (res.audioUrl) {
          setRecordedUrl(res.audioUrl);
        }
        if (res.audioBase64) {
          await handleSend({
            audioBase64: res.audioBase64,
            audioMimeType: res.mimeType,
          });
        } else {
          setMicHint('Aufnahme war leer — bitte noch einmal versuchen.');
        }
        return;
      }
      setMicHint(null);
      setRecordedUrl(null);
      const started = await startMicRecording((lvl) => setMicLevel(lvl));
      if (started.ok) {
        setIsRecording(true);
      } else {
        setMicHint(started.error ?? 'Mikrofon konnte nicht gestartet werden.');
        inputRef.current?.focus();
      }
      return;
    }

    // Mode 2: Live browser SpeechRecognition -> auto-evaluate spoken transcript
    if (isListening) {
      stopSpanishListening();
      setIsListening(false);
      return;
    }
    setMicHint(null);
    if (isLiveSpeechRecognitionAvailable()) {
      setIsListening(true);
      startSpanishListening({
        onTranscript: (txt) => setInputText(txt),
        onFinalTranscript: (spoken) => {
          void handleSend({ text: spoken });
        },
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
      // Mode 3: iOS PWA without Gemini key -> guide directly to iPhone keyboard dictation
      setMicHint(
        'Tippe unten rechts auf 🎙️ deiner iPhone-Tastatur, sprich auf Spanisch und drücke Senden — oder hinterlege im Profil deinen Gemini-Key für direktes 1-Tap-Mikrofon!'
      );
      inputRef.current?.focus();
    }
  };

  const finishConversation = () => {
    const res = recordFreeChatSession(25);
    setUnlockedBadges(res.newlyUnlockedBadges);
    setDone(true);
  };

  if (done) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.summaryCenter}>
          <Text style={styles.emoji}>🗣️</Text>
          <Text style={styles.doneTitle}>Freies Gespräch abgeschlossen!</Text>
          <Text style={styles.doneSub}>
            Du hast {userTurnsCount} spanische Nachrichten im Szenario „{scenario.title}“ geschrieben (+25 XP).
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
            title="Zurück"
            onPress={() => navigation.goBack()}
            variant="primary"
            style={{ width: '100%' }}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ProgressHeader
        progress={Math.min(1, userTurnsCount / 3)}
        onClose={() => navigation.goBack()}
        badgeText={state.geminiApiKey.trim() ? 'KI-Coach' : 'Offline-Coach'}
        badgeTone="blue"
      />

      {/* SCENARIO PICKER */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scenarioScroll}
        contentContainerStyle={styles.scenarioRow}
      >
        {FREE_CHAT_SCENARIOS.map((sc) => {
          const active = sc.id === scenarioId;
          return (
            <Pressable
              key={sc.id}
              onPress={() => switchScenario(sc.id)}
              style={[styles.scenarioPill, active && styles.scenarioPillActive]}
            >
              <Text
                style={[
                  styles.scenarioPillText,
                  active && styles.scenarioPillTextActive,
                ]}
              >
                {sc.shortLabel}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.chatScroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.settingBanner}>
          <Text style={styles.settingTitle}>{scenario.title}</Text>
          <Text style={styles.settingDesc}>{scenario.settingDe}</Text>
        </View>

        {messages.map((msg) => {
          const isTutor = msg.sender === 'tutor';
          return (
            <View key={msg.id} style={{ gap: 6 }}>
              {msg.coachingTipDe ? (
                <View style={styles.coachingBox}>
                  <Text style={styles.coachingText}>
                    💡 Tipp: {msg.coachingTipDe}
                  </Text>
                </View>
              ) : null}
              <View
                style={[
                  styles.bubble,
                  isTutor ? styles.tutorBubble : styles.userBubble,
                ]}
              >
                <Text style={styles.speakerLabel}>
                  {isTutor ? 'Spanisch-Coach' : 'Du'}
                </Text>
                <Text style={styles.bubbleEs}>{msg.textEs}</Text>
                {msg.translationDe ? (
                  <Text style={styles.bubbleDe}>{msg.translationDe}</Text>
                ) : null}
                {isTutor ? (
                  <View style={{ marginTop: 6 }}>
                    <AudioButton text={msg.textEs} compact />
                  </View>
                ) : null}
              </View>
            </View>
          );
        })}

        {isSending ? (
          <View style={[styles.bubble, styles.tutorBubble]}>
            <ActivityIndicator size="small" color={COLORS.audio} />
          </View>
        ) : null}
      </ScrollView>

      {/* INPUT BAR */}
      <View style={styles.footer}>
        {pendingCorrection ? (
          <View style={styles.correctionCard}>
            <Text style={styles.correctionSpoken}>
              ❌ Du hast gesagt: „{pendingCorrection.spokenEs}“
            </Text>
            <Text style={styles.correctionWhy}>
              💡 {pendingCorrection.correctionDe}
            </Text>
            <View style={styles.correctionTargetRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.correctionPrompt}>
                  ✅ Sag es bitte noch einmal richtig:
                </Text>
                <Text style={styles.correctionTargetEs}>
                  „{pendingCorrection.correctedSentenceEs}“
                </Text>
              </View>
              <AudioButton text={pendingCorrection.correctedSentenceEs} compact />
            </View>
          </View>
        ) : null}

        {userTurnsCount >= 3 && !pendingCorrection ? (
          <TactileButton
            title="Gespräch abschließen (+25 XP)"
            onPress={finishConversation}
            variant="gold"
            style={{ marginBottom: 4 }}
          />
        ) : null}

        {chips.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {chips.map((chip) => (
              <Pressable
                key={chip}
                onPress={() => {
                  setInputText(chip);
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
            value={inputText}
            onChangeText={setInputText}
            placeholder="Schreibe oder diktiere (🎙️) frei auf Spanisch…"
            placeholderTextColor={COLORS.subtle}
            style={styles.textInput}
            autoCorrect={false}
          />
          {state.micEnabled && !isSpeakingMuted ? (
            <Pressable
              onPress={toggleMic}
              style={[
                styles.iconBtn,
                { backgroundColor: COLORS.streak },
                (isListening || isRecording) && {
                  backgroundColor: COLORS.danger,
                },
              ]}
            >
              <Ionicons
                name={isListening || isRecording ? 'mic' : 'mic-outline'}
                size={22}
                color={COLORS.white}
              />
            </Pressable>
          ) : null}
          <Pressable
            disabled={!inputText.trim() || isSending}
            onPress={() => void handleSend()}
            style={[
              styles.iconBtn,
              {
                backgroundColor:
                  inputText.trim() && !isSending ? COLORS.primary : COLORS.borderDark,
              },
            ]}
          >
            <Ionicons name="send" size={20} color={COLORS.white} />
          </Pressable>
        </View>

        {isRecording ? (
          <View style={styles.levelMeterTrack}>
            <View
              style={[
                styles.levelMeterFill,
                { width: `${Math.max(8, micLevel)}%` },
              ]}
            />
          </View>
        ) : null}

        {recordedUrl ? (
          <Pressable
            onPress={() => playRecordedAudio(recordedUrl)}
            style={styles.selfPlayChip}
          >
            <Ionicons name="play-circle" size={18} color={COLORS.primaryEdge} />
            <Text style={styles.selfPlayText}>Eigene Aufnahme anhören</Text>
          </Pressable>
        ) : null}

        {micHint ? <Text style={styles.micHint}>{micHint}</Text> : null}

        <AccentKeyboardBar
          onInsert={(ch) => setInputText((prev) => prev + ch)}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, minHeight: 0, backgroundColor: COLORS.surface },
  scenarioScroll: {
    flexGrow: 0,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  scenarioRow: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 8,
  },
  scenarioPill: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderWidth: 1.5,
    borderRadius: RADII.pill,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  scenarioPillActive: {
    backgroundColor: COLORS.audioSoft,
    borderColor: COLORS.audio,
  },
  scenarioPillText: { fontSize: 13, fontWeight: '700', color: COLORS.muted },
  scenarioPillTextActive: { color: COLORS.audioEdge, fontWeight: '800' },
  chatScroll: { padding: 14, gap: 12, paddingBottom: 24 },
  settingBanner: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 2,
  },
  settingTitle: { fontSize: 15, fontWeight: '800', color: COLORS.ink },
  settingDesc: { fontSize: 13, color: COLORS.muted, lineHeight: 18 },
  coachingBox: {
    backgroundColor: COLORS.goldSoft,
    borderColor: COLORS.gold,
    borderWidth: 1,
    borderRadius: RADII.md,
    padding: 10,
  },
  coachingText: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  bubble: {
    borderRadius: RADII.lg,
    padding: 13,
    maxWidth: '90%',
    borderWidth: 1.5,
  },
  tutorBubble: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.white,
    borderColor: COLORS.border,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  speakerLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.muted,
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  bubbleEs: { fontSize: 16, fontWeight: '800', color: COLORS.ink },
  bubbleDe: { fontSize: 13, color: COLORS.muted, marginTop: 3 },
  footer: {
    padding: 12,
    backgroundColor: COLORS.white,
    borderTopWidth: 1.5,
    borderTopColor: COLORS.border,
    gap: 8,
  },
  chipsRow: { gap: 8 },
  suggestionChip: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.borderDark,
    borderWidth: 1,
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  suggestionChipText: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  textInput: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.borderDark,
    borderWidth: 1.5,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.ink,
    fontWeight: '600',
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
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
  selfPlayText: { fontSize: 12, fontWeight: '800', color: COLORS.primaryEdge },
  micHint: { fontSize: 12, fontWeight: '700', color: COLORS.muted },
  correctionCard: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: COLORS.danger,
    borderWidth: 1.5,
    borderRadius: RADII.md,
    padding: 11,
    gap: 5,
  },
  correctionSpoken: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.dangerEdge,
  },
  correctionWhy: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
    lineHeight: 18,
  },
  correctionTargetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: RADII.sm,
    padding: 8,
    marginTop: 2,
  },
  correctionPrompt: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primaryEdge,
  },
  correctionTargetEs: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
  levelMeterTrack: {
    height: 8,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.border,
    overflow: 'hidden',
  },
  levelMeterFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: RADII.pill,
  },
  summaryCenter: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
  },
  emoji: { fontSize: 56 },
  doneTitle: {
    fontSize: 25,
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
  badgeHeading: { fontSize: 14, fontWeight: '800', color: COLORS.ink },
  badgeLine: { fontSize: 14, color: COLORS.ink },
});
