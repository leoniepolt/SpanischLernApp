import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TactileButton } from '../components/TactileButton';
import { useApp } from '../store/AppContext';
import { COLORS, RADII } from '../theme/colors';
import type { DailyGoal } from '../types/curriculum';

const GOAL_OPTIONS: Array<{
  goal: DailyGoal;
  label: string;
  time: string;
  desc: string;
}> = [
  {
    goal: 5,
    label: '5 neue Vokabeln / Tag',
    time: 'ca. 5 Min.',
    desc: 'Entspannt einsteigen (1 Lektion pro Tag)',
  },
  {
    goal: 10,
    label: '10 neue Vokabeln / Tag',
    time: 'ca. 10 Min.',
    desc: 'Empfohlen für konstante Fortschritte',
  },
  {
    goal: 15,
    label: '15 neue Vokabeln / Tag',
    time: 'ca. 15–20 Min.',
    desc: 'Intensiv lernen & schneller zu A2',
  },
];

export const OnboardingScreen: React.FC = () => {
  const { completeOnboarding } = useApp();
  const [selectedGoal, setSelectedGoal] = useState<DailyGoal>(10);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heroBadge}>
          <Text style={styles.heroFlag}>🇪🇸</Text>
          <Text style={styles.heroBadgeText}>Europäisches Spanisch · A1</Text>
        </View>

        <Text style={styles.title}>¡Vamos! Spanisch im Kontext lernen</Text>
        <Text style={styles.subtitle}>
          Verstehe echte Sätze, trainiere deine Aussprache per Mikrofon und schalte das nächste Level nur durch echte Beherrschung frei.
        </Text>

        <View style={styles.rulesCard}>
          <Text style={styles.rulesTitle}>So funktioniert dein Aufstieg</Text>
          <Text style={styles.ruleItem}>
            1. <Text style={styles.bold}>100 % Level-Abschluss:</Text> Alle Lektionen und der Alltagsdialog müssen erledigt sein.
          </Text>
          <Text style={styles.ruleItem}>
            2. <Text style={styles.bold}>Abschlussprüfung &gt; 80 %:</Text> Mindestens 9 von 10 Fragen richtig — ohne Tipps.
          </Text>
          <Text style={styles.ruleItem}>
            3. <Text style={styles.bold}>Strenger Streak:</Text> Dein Streak zählt, sobald du dein volles Tagesziel erreichst.
          </Text>
        </View>

        <Text style={styles.sectionHeading}>Wähle dein Tagesziel:</Text>

        <View style={styles.goalList}>
          {GOAL_OPTIONS.map((opt) => {
            const active = selectedGoal === opt.goal;
            return (
              <Pressable
                key={opt.goal}
                onPress={() => setSelectedGoal(opt.goal)}
                style={[styles.goalCard, active && styles.goalCardActive]}
              >
                <View style={styles.goalTop}>
                  <Text
                    style={[
                      styles.goalLabel,
                      active && styles.goalLabelActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                  <View style={styles.timePill}>
                    <Text style={styles.timeText}>{opt.time}</Text>
                  </View>
                </View>
                <Text style={styles.goalDesc}>{opt.desc}</Text>
              </Pressable>
            );
          })}
        </View>

        <TactileButton
          title={`Mit ${selectedGoal} Vokabeln/Tag starten`}
          onPress={() => completeOnboarding(selectedGoal)}
          variant="primary"
          style={styles.cta}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  content: {
    padding: 22,
    paddingBottom: 40,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    marginBottom: 16,
  },
  heroFlag: {
    fontSize: 18,
  },
  heroBadgeText: {
    color: COLORS.primaryEdge,
    fontWeight: '800',
    fontSize: 13,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.ink,
    lineHeight: 34,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.muted,
    lineHeight: 23,
    marginBottom: 20,
  },
  rulesCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 16,
    gap: 8,
    marginBottom: 22,
  },
  rulesTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
    marginBottom: 2,
  },
  ruleItem: {
    fontSize: 14,
    color: COLORS.muted,
    lineHeight: 20,
  },
  bold: {
    fontWeight: '800',
    color: COLORS.ink,
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.ink,
    marginBottom: 12,
  },
  goalList: {
    gap: 12,
    marginBottom: 24,
  },
  goalCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderBottomWidth: 4,
    borderColor: COLORS.borderDark,
    padding: 16,
    gap: 4,
  },
  goalCardActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  goalTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  goalLabel: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink,
  },
  goalLabelActive: {
    color: COLORS.primaryEdge,
  },
  timePill: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
  },
  goalDesc: {
    fontSize: 13,
    color: COLORS.muted,
  },
  cta: {
    marginTop: 4,
  },
});
