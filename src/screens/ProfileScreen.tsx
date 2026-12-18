import React, { useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TactileButton } from '../components/TactileButton';
import { BADGES } from '../data/badges';
import { useApp } from '../store/AppContext';
import { COLORS, RADII } from '../theme/colors';
import type { DailyGoal } from '../types/curriculum';
import { addDaysToDateKey, getLocalDateKey } from '../utils/progression';

const GOAL_CHOICES: DailyGoal[] = [5, 10, 15];
const WEEKDAY_LABELS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

export const ProfileScreen: React.FC = () => {
  const {
    state,
    effectiveStreak,
    todayNewVocabCount,
    isAudioMuted,
    isSpeakingMuted,
    audioMuteMinutesLeft,
    speakingMuteMinutesLeft,
    setDailyGoal,
    toggleMicEnabled,
    togglePreferSlowAudio,
    unmuteAudio,
    unmuteSpeaking,
    setGeminiApiKey,
    resetProgress,
  } = useApp();

  const [apiKeyDraft, setApiKeyDraft] = useState(state.geminiApiKey);
  const [apiSaved, setApiSaved] = useState(false);

  const learnedCount = Object.keys(state.vocabProgress).length;

  const last7Days = useMemo(() => {
    const today = getLocalDateKey();
    const list: Array<{ key: string; label: string; completed: boolean }> = [];
    for (let offset = -6; offset <= 0; offset += 1) {
      const key = addDaysToDateKey(today, offset);
      const [y, m, d] = key.split('-').map(Number);
      const dt = new Date(y, (m || 1) - 1, d || 1);
      list.push({
        key,
        label: WEEKDAY_LABELS[dt.getDay()],
        completed: state.completedDates.includes(key),
      });
    }
    return list;
  }, [state.completedDates]);

  const confirmReset = () => {
    if (Platform.OS === 'web') {
      resetProgress();
      return;
    }
    Alert.alert(
      'Fortschritt zurücksetzen?',
      'Alle XP, Streaks, gelernten Vokabeln und bestandenen Prüfungen werden lokal gelöscht.',
      [
        { text: 'Abbrechen', style: 'cancel' },
        { text: 'Zurücksetzen', style: 'destructive', onPress: resetProgress },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Dein Profil &amp; Einstellungen</Text>

        {/* KPI GRID */}
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiValue}>🔥 {effectiveStreak}</Text>
            <Text style={styles.kpiLabel}>Aktueller Streak</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiValue}>🏅 {state.longestStreak}</Text>
            <Text style={styles.kpiLabel}>Längster Streak</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiValue}>⚡ {state.totalXp}</Text>
            <Text style={styles.kpiLabel}>Gesamt-XP</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiValue}>📚 {learnedCount}</Text>
            <Text style={styles.kpiLabel}>Gelernte Wörter</Text>
          </View>
        </View>

        {/* 7-DAY STREAK STRIP */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Letzte 7 Tage (Tagesziel-Streak)</Text>
          <Text style={styles.cardSub}>
            Heute: {todayNewVocabCount}/{state.dailyGoal} neuen Vokabeln
          </Text>
          <View style={styles.weekRow}>
            {last7Days.map((day) => (
              <View key={day.key} style={styles.dayCol}>
                <View
                  style={[
                    styles.dayCircle,
                    day.completed && styles.dayCircleActive,
                  ]}
                >
                  <Text style={styles.dayEmoji}>
                    {day.completed ? '🔥' : '·'}
                  </Text>
                </View>
                <Text style={styles.dayLabel}>{day.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* DAILY GOAL SELECTOR */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Tägliches Lernziel (neue Vokabeln)</Text>
          <Text style={styles.cardSub}>
            Wähle jederzeit aus, wie viele neue Wörter pro Tag für deinen Streak zählen:
          </Text>
          <View style={styles.goalRow}>
            {GOAL_CHOICES.map((goal) => {
              const active = state.dailyGoal === goal;
              return (
                <Pressable
                  key={goal}
                  onPress={() => setDailyGoal(goal)}
                  style={[styles.goalBtn, active && styles.goalBtnActive]}
                >
                  <Text
                    style={[
                      styles.goalNum,
                      active && styles.goalNumActive,
                    ]}
                  >
                    {goal}
                  </Text>
                  <Text
                    style={[
                      styles.goalUnit,
                      active && styles.goalNumActive,
                    ]}
                  >
                    / Tag
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* AUDIO & MIC SETTINGS */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Audio &amp; Mikrofon (es-ES)</Text>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchLabel}>Mikrofon-Ausspracheübungen</Text>
              <Text style={styles.switchDesc}>
                Aktiviert Sprech-Checks in Lektionen &amp; Dialogen
              </Text>
            </View>
            <Switch
              value={state.micEnabled}
              onValueChange={toggleMicEnabled}
              trackColor={{ false: COLORS.borderDark, true: COLORS.primary }}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchLabel}>Standardmäßig langsam sprechen</Text>
              <Text style={styles.switchDesc}>
                Spielt spanische Beispielsätze etwas langsamer ab
              </Text>
            </View>
            <Switch
              value={state.preferSlowAudio}
              onValueChange={togglePreferSlowAudio}
              trackColor={{ false: COLORS.borderDark, true: COLORS.primary }}
            />
          </View>

          {isAudioMuted || isSpeakingMuted ? (
            <>
              <View style={styles.divider} />
              {isAudioMuted ? (
                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>🔇 Hören pausiert</Text>
                    <Text style={styles.switchDesc}>
                      Noch ca. {audioMuteMinutesLeft} Min. (Leseaufgaben aktiv)
                    </Text>
                  </View>
                  <Pressable onPress={unmuteAudio} style={styles.unmuteChip}>
                    <Text style={styles.unmuteText}>Aktivieren</Text>
                  </Pressable>
                </View>
              ) : null}
              {isSpeakingMuted ? (
                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>🎙️ Sprechen pausiert</Text>
                    <Text style={styles.switchDesc}>
                      Noch ca. {speakingMuteMinutesLeft} Min. (Satzbau aktiv)
                    </Text>
                  </View>
                  <Pressable onPress={unmuteSpeaking} style={styles.unmuteChip}>
                    <Text style={styles.unmuteText}>Aktivieren</Text>
                  </Pressable>
                </View>
              ) : null}
            </>
          ) : null}
        </View>

        {/* OPTIONAL AI CONVERSATION KEY */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Freie KI-Unterhaltung (Optional)</Text>
          <Text style={styles.cardSub}>
            Der Spanisch-Chat funktioniert bereits 100 % offline. Optional kannst du hier deinen eigenen Gemini API-Key eingeben, um online komplett offene KI-Gespräche zu führen (wird nur lokal auf deinem iPhone gespeichert).
          </Text>
          <TextInput
            value={apiKeyDraft}
            onChangeText={(txt) => {
              setApiKeyDraft(txt);
              setApiSaved(false);
            }}
            placeholder="AIza… (optional leer lassen für Offline-Coach)"
            placeholderTextColor={COLORS.subtle}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.apiInput}
          />
          <View style={styles.apiBtnRow}>
            <Pressable
              onPress={() => {
                setGeminiApiKey(apiKeyDraft);
                setApiSaved(true);
              }}
              style={styles.unmuteChip}
            >
              <Text style={styles.unmuteText}>
                {apiSaved ? '✓ Gespeichert' : 'Key speichern'}
              </Text>
            </Pressable>
            {state.geminiApiKey ? (
              <Pressable
                onPress={() => {
                  setApiKeyDraft('');
                  setGeminiApiKey('');
                  setApiSaved(false);
                }}
                style={styles.clearChip}
              >
                <Text style={styles.clearText}>Offline-Modus nutzen</Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* BADGES */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Erfolge &amp; Badges ({state.unlockedBadgeIds.length}/{BADGES.length})
          </Text>
          <View style={styles.badgesGrid}>
            {BADGES.map((badge) => {
              const unlocked = state.unlockedBadgeIds.includes(badge.id);
              return (
                <View
                  key={badge.id}
                  style={[
                    styles.badgeCard,
                    !unlocked && styles.badgeCardLocked,
                  ]}
                >
                  <Text style={styles.badgeIcon}>{badge.icon}</Text>
                  <Text style={styles.badgeTitle}>{badge.title}</Text>
                  <Text style={styles.badgeDesc}>{badge.description}</Text>
                </View>
              );
            })}
          </View>
        </View>

        <TactileButton
          title="Lernfortschritt zurücksetzen"
          onPress={confirmReset}
          variant="outline"
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    minHeight: 0,
    backgroundColor: COLORS.surface,
  },
  scroll: {
    padding: 18,
    gap: 14,
    paddingBottom: 38,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.ink,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: '47%',
    flexGrow: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 14,
    gap: 4,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.ink,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.xl,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 16,
    gap: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink,
  },
  cardSub: {
    fontSize: 13,
    color: COLORS.muted,
    lineHeight: 19,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  dayCol: {
    alignItems: 'center',
    gap: 5,
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleActive: {
    backgroundColor: COLORS.streakSoft,
    borderColor: COLORS.streak,
  },
  dayEmoji: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.muted,
  },
  dayLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
  },
  goalRow: {
    flexDirection: 'row',
    gap: 10,
  },
  goalBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderColor: COLORS.borderDark,
    borderWidth: 1.5,
    borderBottomWidth: 4,
    borderRadius: RADII.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  goalBtnActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  goalNum: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.ink,
  },
  goalNumActive: {
    color: COLORS.primaryEdge,
  },
  goalUnit: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  switchLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
  },
  switchDesc: {
    fontSize: 12,
    color: COLORS.muted,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  unmuteChip: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
    borderWidth: 1,
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  unmuteText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryEdge,
  },
  apiInput: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.borderDark,
    borderWidth: 1.5,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.ink,
  },
  apiBtnRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  clearChip: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.borderDark,
    borderWidth: 1,
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  clearText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  badgeCard: {
    width: '47%',
    flexGrow: 1,
    backgroundColor: COLORS.goldSoft,
    borderColor: COLORS.goldEdge,
    borderWidth: 1.5,
    borderRadius: RADII.md,
    padding: 12,
    gap: 4,
  },
  badgeCardLocked: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    opacity: 0.55,
  },
  badgeIcon: {
    fontSize: 24,
  },
  badgeTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
  },
  badgeDesc: {
    fontSize: 11,
    color: COLORS.muted,
    lineHeight: 15,
  },
});
