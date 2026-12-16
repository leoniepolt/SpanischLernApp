import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { A1_MASTER_LEVEL, LEVELS } from '../data/curriculum';
import { useApp } from '../store/AppContext';
import { COLORS, RADII } from '../theme/colors';
import type { RootStackParamList } from '../types/navigation';
import {
  getLatestExamAttemptForLevel,
  getLevelProgress,
  getPassedExamForLevel,
  isExamUnlocked,
  isLevelUnlocked,
} from '../utils/progression';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export const HomePathScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { state, effectiveStreak, todayNewVocabCount } = useApp();

  const dailyGoalReached = todayNewVocabCount >= state.dailyGoal;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* TOP GAMIFICATION HEADER */}
      <View style={styles.topBar}>
        <View style={[styles.statPill, styles.streakPill]}>
          <Text style={styles.statEmoji}>🔥</Text>
          <Text style={[styles.statText, { color: COLORS.streak }]}>
            {effectiveStreak} {effectiveStreak === 1 ? 'Tag' : 'Tage'}
          </Text>
        </View>

        <View
          style={[
            styles.statPill,
            dailyGoalReached ? styles.goalDonePill : styles.goalPill,
          ]}
        >
          <Text style={styles.statEmoji}>{dailyGoalReached ? '✅' : '🎯'}</Text>
          <Text
            style={[
              styles.statText,
              { color: dailyGoalReached ? COLORS.primaryEdge : COLORS.ink },
            ]}
          >
            {todayNewVocabCount}/{state.dailyGoal} Wörter
          </Text>
        </View>

        <View style={[styles.statPill, styles.xpPill]}>
          <Text style={styles.statEmoji}>⚡</Text>
          <Text style={[styles.statText, { color: COLORS.audioEdge }]}>
            {state.totalXp} XP
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.headerIntro}>
          <Text style={styles.cefrTitle}>Spanisch A1 · Castellano</Text>
          <Text style={styles.cefrSubtitle}>
            Erreiche 100 % in jedem Level und bestehe die Prüfung mit &gt; 80 %, um aufzusteigen.
          </Text>
        </View>

        {LEVELS.map((level) => {
          const unlocked = isLevelUnlocked(level.order, LEVELS, state);
          const progress = getLevelProgress(level, state);
          const examStatus = isExamUnlocked(level, state);

          if (level.comingSoon) {
            return (
              <View key={level.id} style={styles.comingSoonCard}>
                <View style={styles.levelHeaderRow}>
                  <View style={styles.lockedTag}>
                    <Ionicons name="lock-closed" size={14} color={COLORS.muted} />
                    <Text style={styles.lockedTagText}>
                      A1 · Level {level.order}
                    </Text>
                  </View>
                  <Text style={styles.soonBadge}>Phase 2</Text>
                </View>
                <Text style={styles.comingTitle}>{level.title}</Text>
                <Text style={styles.comingDesc}>{level.description}</Text>
              </View>
            );
          }

          return (
            <View
              key={level.id}
              style={[styles.levelCard, !unlocked && styles.levelCardLocked]}
            >
              {/* LEVEL BANNER */}
              <View style={styles.levelHeaderRow}>
                <View
                  style={[
                    styles.cefrBadge,
                    !unlocked && { backgroundColor: COLORS.border },
                  ]}
                >
                  <Text
                    style={[
                      styles.cefrBadgeText,
                      !unlocked && { color: COLORS.muted },
                    ]}
                  >
                    A1 · Level {level.order}
                  </Text>
                </View>

                {examStatus.passedAttempt ? (
                  <View style={styles.masteredBadge}>
                    <Ionicons
                      name="trophy"
                      size={14}
                      color={COLORS.goldEdge}
                    />
                    <Text style={styles.masteredText}>
                      Bestanden ({examStatus.passedAttempt.scorePercent} %)
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.percentText}>{progress.percent} %</Text>
                )}
              </View>

              <Text style={styles.levelTitle}>{level.title}</Text>
              <Text style={styles.levelDesc}>{level.description}</Text>

              {/* PROGRESS BAR */}
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${progress.percent}%` },
                  ]}
                />
              </View>

              {!unlocked ? (
                <View style={styles.lockNotice}>
                  <Ionicons
                    name="lock-closed"
                    size={18}
                    color={COLORS.muted}
                  />
                  <Text style={styles.lockNoticeText}>
                    Gesperrt: Schließe Level {level.order - 1} zu 100 % ab und bestehe die Abschlussprüfung mit &gt; 80 %.
                  </Text>
                </View>
              ) : (
                <View style={styles.nodesContainer}>
                  {/* LESSONS */}
                  {level.lessons.map((lesson, idx) => {
                    const done = state.completedLessonIds.includes(lesson.id);
                    const prevDone =
                      idx === 0 ||
                      state.completedLessonIds.includes(
                        level.lessons[idx - 1].id
                      );
                    return (
                      <Pressable
                        key={lesson.id}
                        onPress={() =>
                          navigation.navigate('Lesson', { lessonId: lesson.id })
                        }
                        style={({ pressed }) => [
                          styles.nodeRow,
                          done && styles.nodeRowDone,
                          !done && prevDone && styles.nodeRowActive,
                          pressed && styles.nodePressed,
                        ]}
                      >
                        <View
                          style={[
                            styles.nodeCircle,
                            done && styles.nodeCircleDone,
                            !done && prevDone && styles.nodeCircleActive,
                          ]}
                        >
                          {done ? (
                            <Ionicons
                              name="checkmark"
                              size={20}
                              color={COLORS.white}
                            />
                          ) : (
                            <Text
                              style={[
                                styles.nodeNum,
                                !done && prevDone && { color: COLORS.white },
                              ]}
                            >
                              {lesson.order}
                            </Text>
                          )}
                        </View>
                        <View style={styles.nodeInfo}>
                          <Text style={styles.nodeTitle}>{lesson.title}</Text>
                          <Text style={styles.nodeSub}>{lesson.subtitle}</Text>
                        </View>
                        <Ionicons
                          name="chevron-forward"
                          size={20}
                          color={COLORS.muted}
                        />
                      </Pressable>
                    );
                  })}

                  {/* DIALOGUE NODE */}
                  {level.dialogue ? (() => {
                    const dlg = level.dialogue;
                    const dlgDone = state.completedDialogueIds.includes(dlg.id);
                    return (
                      <Pressable
                        onPress={() =>
                          navigation.navigate('Dialogue', {
                            dialogueId: dlg.id,
                          })
                        }
                        style={({ pressed }) => [
                          styles.nodeRow,
                          dlgDone && styles.nodeRowDone,
                          pressed && styles.nodePressed,
                        ]}
                      >
                        <View
                          style={[
                            styles.nodeCircle,
                            {
                              backgroundColor: dlgDone
                                ? COLORS.primary
                                : COLORS.audio,
                            },
                          ]}
                        >
                          <Ionicons
                            name={dlgDone ? 'checkmark' : 'chatbubbles'}
                            size={18}
                            color={COLORS.white}
                          />
                        </View>
                        <View style={styles.nodeInfo}>
                          <Text style={styles.nodeTitle}>
                            Unterhaltung: {dlg.title}
                          </Text>
                          <Text style={styles.nodeSub}>
                            Alltagsdialog per Mikrofon &amp; Audio
                          </Text>
                        </View>
                        <Ionicons
                          name="chevron-forward"
                          size={20}
                          color={COLORS.muted}
                        />
                      </Pressable>
                    );
                  })() : null}

                  {/* FINAL EXAM NODE */}
                  <Pressable
                    disabled={!examStatus.unlocked}
                    onPress={() =>
                      navigation.navigate('Exam', {
                        levelId: level.id,
                        mode: examStatus.needsRemediation
                          ? 'remediation'
                          : 'exam',
                      })
                    }
                    style={({ pressed }) => [
                      styles.examNode,
                      !examStatus.unlocked && styles.examNodeLocked,
                      examStatus.needsRemediation && styles.examNodeRemediation,
                      examStatus.passedAttempt && styles.examNodePassed,
                      pressed && examStatus.unlocked && styles.nodePressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.nodeCircle,
                        {
                          backgroundColor: !examStatus.unlocked
                            ? COLORS.borderDark
                            : examStatus.needsRemediation
                              ? COLORS.danger
                              : COLORS.gold,
                        },
                      ]}
                    >
                      <Ionicons
                        name={
                          !examStatus.unlocked
                            ? 'lock-closed'
                            : examStatus.needsRemediation
                              ? 'medkit'
                              : 'trophy'
                        }
                        size={19}
                        color={
                          !examStatus.unlocked || examStatus.needsRemediation
                            ? COLORS.white
                            : COLORS.ink
                        }
                      />
                    </View>
                    <View style={styles.nodeInfo}>
                      <Text style={styles.nodeTitle}>
                        {examStatus.needsRemediation
                          ? 'Fehler-Übungsrunde (Pflicht)'
                          : `Abschlussprüfung Level ${level.order}`}
                      </Text>
                      <Text style={styles.nodeSub}>
                        {!examStatus.unlocked
                          ? `Erst bei 100 % Level-Fortschritt (aktuell ${progress.percent} %)`
                          : examStatus.needsRemediation
                            ? 'Letzte Prüfung ≤ 80 % — Fehler üben, dann sofort neu testen'
                            : examStatus.passedAttempt
                              ? `Bestanden mit ${examStatus.passedAttempt.scorePercent} % (erneut üben)`
                              : 'Erfordert > 80 % (mind. 9/10 richtig) ohne Tipps'}
                      </Text>
                    </View>
                    {examStatus.unlocked ? (
                      <Ionicons
                        name="chevron-forward"
                        size={20}
                        color={COLORS.ink}
                      />
                    ) : null}
                  </Pressable>
                </View>
              )}
            </View>
          );
        })}
        {(() => {
          const level10 = LEVELS[LEVELS.length - 1];
          const l10Unlocked =
            Boolean(level10) &&
            getLevelProgress(level10, state).is100Percent &&
            Boolean(getPassedExamForLevel(level10.id, state));
          const masterPassed = getPassedExamForLevel(A1_MASTER_LEVEL.id, state);
          const masterLatest = getLatestExamAttemptForLevel(A1_MASTER_LEVEL.id, state);
          const masterNeedsRem =
            l10Unlocked &&
            Boolean(masterLatest) &&
            !masterLatest?.passed &&
            !masterLatest?.remediationCompleted;

          return (
            <View
              style={[
                styles.levelCard,
                !l10Unlocked && styles.levelCardLocked,
                masterPassed && { borderColor: COLORS.goldEdge, backgroundColor: COLORS.goldSoft },
              ]}
            >
              <View style={styles.levelHeaderRow}>
                <View style={[styles.cefrBadge, { backgroundColor: COLORS.goldSoft }]}>
                  <Text style={[styles.cefrBadgeText, { color: COLORS.goldEdge }]}>
                    🎓 Meilenstein A1 → A2
                  </Text>
                </View>
                {masterPassed ? (
                  <View style={styles.masteredBadge}>
                    <Ionicons name="trophy" size={14} color={COLORS.goldEdge} />
                    <Text style={styles.masteredText}>
                      Bestanden ({masterPassed.scorePercent} %)
                    </Text>
                  </View>
                ) : null}
              </View>

              <Text style={styles.levelTitle}>{A1_MASTER_LEVEL.title}</Text>
              <Text style={styles.levelDesc}>{A1_MASTER_LEVEL.description}</Text>

              <Pressable
                disabled={!l10Unlocked}
                onPress={() =>
                  navigation.navigate('Exam', {
                    levelId: A1_MASTER_LEVEL.id,
                    mode: masterNeedsRem ? 'remediation' : 'exam',
                  })
                }
                style={({ pressed }) => [
                  styles.examNode,
                  !l10Unlocked && styles.examNodeLocked,
                  masterNeedsRem && styles.examNodeRemediation,
                  masterPassed && styles.examNodePassed,
                  pressed && l10Unlocked && styles.nodePressed,
                ]}
              >
                <View
                  style={[
                    styles.nodeCircle,
                    {
                      backgroundColor: !l10Unlocked
                        ? COLORS.borderDark
                        : masterNeedsRem
                          ? COLORS.danger
                          : COLORS.gold,
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      !l10Unlocked
                        ? 'lock-closed'
                        : masterNeedsRem
                          ? 'medkit'
                          : 'school'
                    }
                    size={19}
                    color={
                      !l10Unlocked || masterNeedsRem ? COLORS.white : COLORS.ink
                    }
                  />
                </View>
                <View style={styles.nodeInfo}>
                  <Text style={styles.nodeTitle}>
                    {masterNeedsRem
                      ? 'Fehler-Übungsrunde (A1-Prüfung)'
                      : 'A1-Gesamtprüfung starten'}
                  </Text>
                  <Text style={styles.nodeSub}>
                    {!l10Unlocked
                      ? 'Schließe erst Level 10 zu 100 % ab und bestehe die Prüfung (> 80 %).'
                      : masterNeedsRem
                        ? 'Letzter Versuch ≤ 80 % — Fehler üben, dann sofort neu testen'
                        : masterPassed
                          ? `A1 abgeschlossen mit ${masterPassed.scorePercent} %!`
                          : '15 Aufgaben aus Level 1–10 · erfordert > 80 % (mind. 13/15)'}
                  </Text>
                </View>
                {l10Unlocked ? (
                  <Ionicons name="chevron-forward" size={20} color={COLORS.ink} />
                ) : null}
              </Pressable>
            </View>
          );
        })()}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.border,
    gap: 8,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  streakPill: {
    backgroundColor: COLORS.streakSoft,
  },
  goalPill: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  goalDonePill: {
    backgroundColor: COLORS.primarySoft,
  },
  xpPill: {
    backgroundColor: COLORS.audioSoft,
  },
  statEmoji: {
    fontSize: 15,
  },
  statText: {
    fontSize: 13,
    fontWeight: '800',
  },
  scroll: {
    padding: 16,
    paddingBottom: 36,
    gap: 16,
  },
  headerIntro: {
    marginBottom: 2,
  },
  cefrTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.ink,
  },
  cefrSubtitle: {
    fontSize: 14,
    color: COLORS.muted,
    marginTop: 4,
    lineHeight: 20,
  },
  levelCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.xl,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 16,
    gap: 10,
  },
  levelCardLocked: {
    opacity: 0.85,
    backgroundColor: '#F3F4F6',
  },
  levelHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cefrBadge: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  cefrBadgeText: {
    color: COLORS.primaryEdge,
    fontWeight: '800',
    fontSize: 12,
  },
  percentText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
  masteredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.goldSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  masteredText: {
    color: COLORS.ink,
    fontWeight: '800',
    fontSize: 12,
  },
  levelTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.ink,
  },
  levelDesc: {
    fontSize: 14,
    color: COLORS.muted,
    lineHeight: 20,
  },
  progressTrack: {
    height: 10,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.border,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: RADII.pill,
  },
  lockNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.white,
    padding: 12,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 4,
  },
  lockNoticeText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.muted,
    lineHeight: 18,
    fontWeight: '600',
  },
  nodesContainer: {
    gap: 10,
    marginTop: 6,
  },
  nodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 12,
  },
  nodeRowDone: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  nodeRowActive: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.primary,
    borderBottomWidth: 4,
  },
  nodePressed: {
    opacity: 0.85,
  },
  nodeCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.borderDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeCircleDone: {
    backgroundColor: COLORS.primary,
  },
  nodeCircleActive: {
    backgroundColor: COLORS.primary,
  },
  nodeNum: {
    color: COLORS.ink,
    fontWeight: '900',
    fontSize: 16,
  },
  nodeInfo: {
    flex: 1,
    gap: 2,
  },
  nodeTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  nodeSub: {
    fontSize: 12,
    color: COLORS.muted,
    lineHeight: 17,
  },
  examNode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.goldSoft,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderBottomWidth: 4,
    borderColor: COLORS.goldEdge,
    padding: 13,
    marginTop: 4,
  },
  examNodeLocked: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderBottomWidth: 1.5,
    opacity: 0.75,
  },
  examNodeRemediation: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: COLORS.danger,
  },
  examNodePassed: {
    backgroundColor: COLORS.goldSoft,
    borderColor: COLORS.goldEdge,
  },
  comingSoonCard: {
    backgroundColor: '#F3F4F6',
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 6,
    opacity: 0.8,
  },
  lockedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  lockedTagText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.muted,
  },
  soonBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.muted,
    backgroundColor: COLORS.white,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADII.pill,
  },
  comingTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink,
  },
  comingDesc: {
    fontSize: 13,
    color: COLORS.muted,
  },
});
