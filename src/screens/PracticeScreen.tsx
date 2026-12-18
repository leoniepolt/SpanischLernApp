import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TactileButton } from '../components/TactileButton';
import { LEVELS } from '../data/curriculum';
import { useApp } from '../store/AppContext';
import { COLORS, RADII } from '../theme/colors';
import type { RootStackParamList } from '../types/navigation';
import { getDueVocabIds, isLevelUnlocked } from '../utils/progression';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export const PracticeScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { state } = useApp();

  const learnedCount = Object.keys(state.vocabProgress).length;
  const dueIds = getDueVocabIds(state);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Sprechen &amp; Wiederholen</Text>
        <Text style={styles.subtitle}>
          Halte deinen Wortschatz mit Spaced Repetition aktiv und übe freies Sprechen im Alltag.
        </Text>

        {/* FREE CONVERSATION CARD */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBox, { backgroundColor: COLORS.purpleSoft }]}>
              <Ionicons name="chatbubble-ellipses" size={24} color={COLORS.purple} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Freie Unterhaltung (Spanisch-Chat)</Text>
              <Text style={styles.cardDesc}>
                Führe freie Alltagsgespräche mit sofortigen Grammatik-Tipps — 100 % offline oder optional mit KI.
              </Text>
            </View>
          </View>
          <TactileButton
            title="Freies Gespräch starten"
            onPress={() => navigation.navigate('FreeChat', {})}
            variant="gold"
          />
        </View>

        {/* SRS REVIEW CARD */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBox, { backgroundColor: COLORS.primarySoft }]}>
              <Ionicons name="refresh" size={24} color={COLORS.primaryEdge} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>SRS-Wiederholung</Text>
              <Text style={styles.cardDesc}>
                {learnedCount === 0
                  ? 'Schließe erst eine Lektion ab, um Vokabeln im Satz zu wiederholen.'
                  : dueIds.length > 0
                    ? `${dueIds.length} Vokabeln sind heute zur Wiederholung fällig.`
                    : `Alles aktuell! Du kannst jederzeit ${learnedCount} gelernte Wörter auffrischen.`}
              </Text>
            </View>
          </View>
          <TactileButton
            title={
              dueIds.length > 0
                ? `Jetzt ${Math.min(6, dueIds.length)} Wörter wiederholen`
                : 'Freiwillige Wiederholung starten'
            }
            onPress={() => navigation.navigate('Review', { mode: 'srs' })}
            disabled={learnedCount === 0}
            variant="primary"
          />
        </View>

        {/* PRONUNCIATION STUDIO */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBox, { backgroundColor: COLORS.streakSoft }]}>
              <Ionicons name="mic" size={24} color={COLORS.streak} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Aussprache-Studio (Castellano)</Text>
              <Text style={styles.cardDesc}>
                Trainiere spanische Sätze per Mikrofon mit Wort-für-Wort-Auswertung.
              </Text>
            </View>
          </View>
          <TactileButton
            title="Aussprache trainieren"
            onPress={() =>
              navigation.navigate('Review', { mode: 'pronunciation' })
            }
            disabled={learnedCount === 0}
            variant="secondary"
          />
        </View>

        {/* DIALOGUES LIST */}
        <Text style={styles.sectionTitle}>Alltags-Unterhaltungen</Text>

        {LEVELS.filter((l) => l.dialogue).map((level) => {
          const unlocked = isLevelUnlocked(level.order, LEVELS, state);
          const done = state.completedDialogueIds.includes(level.dialogue!.id);
          return (
            <Pressable
              key={level.dialogue!.id}
              disabled={!unlocked}
              onPress={() =>
                navigation.navigate('Dialogue', {
                  dialogueId: level.dialogue!.id,
                })
              }
              style={[styles.dialogueCard, !unlocked && styles.dialogueLocked]}
            >
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.dialogueLevel}>
                  {level.cefr} · Level {level.order} {done ? '· ✅ Abgeschlossen' : ''}
                </Text>
                <Text style={styles.dialogueTitle}>{level.dialogue!.title}</Text>
                <Text style={styles.dialogueDesc}>
                  {unlocked
                    ? level.dialogue!.settingDe
                    : `Schalte Level ${level.order} durch 100 % & > 80 % Prüfung in Level ${level.order - 1} frei.`}
                </Text>
              </View>
              <Ionicons
                name={unlocked ? 'chatbubbles' : 'lock-closed'}
                size={22}
                color={unlocked ? COLORS.audio : COLORS.muted}
              />
            </Pressable>
          );
        })}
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
    paddingBottom: 34,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.ink,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.muted,
    lineHeight: 20,
    marginBottom: 4,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.xl,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 16,
    gap: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
  },
  cardDesc: {
    fontSize: 13,
    color: COLORS.muted,
    lineHeight: 18,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.ink,
    marginTop: 8,
  },
  dialogueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderBottomWidth: 4,
    borderColor: COLORS.borderDark,
    padding: 14,
  },
  dialogueLocked: {
    opacity: 0.65,
    backgroundColor: '#F3F4F6',
    borderBottomWidth: 1.5,
  },
  dialogueLevel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.audioEdge,
  },
  dialogueTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink,
  },
  dialogueDesc: {
    fontSize: 13,
    color: COLORS.muted,
    lineHeight: 18,
  },
});
