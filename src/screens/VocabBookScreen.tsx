import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AudioButton } from '../components/AudioButton';
import { ALL_VOCAB, LEVELS } from '../data/curriculum';
import { useApp } from '../store/AppContext';
import { COLORS, RADII } from '../theme/colors';
import { isLevelUnlocked } from '../utils/progression';

export const VocabBookScreen: React.FC = () => {
  const { state } = useApp();
  const [tab, setTab] = useState<'vocab' | 'grammar'>('vocab');
  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<string>('all');

  const learnedIds = useMemo(
    () => new Set(Object.keys(state.vocabProgress)),
    [state.vocabProgress]
  );

  const filteredVocab = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_VOCAB.filter((item) => {
      if (!learnedIds.has(item.id)) return false;
      if (levelFilter === 'cefr-a1' && !item.levelId.startsWith('a1-')) return false;
      if (levelFilter === 'cefr-a2' && !item.levelId.startsWith('a2-')) return false;
      if (
        levelFilter !== 'all' &&
        levelFilter !== 'cefr-a1' &&
        levelFilter !== 'cefr-a2' &&
        item.levelId !== levelFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.es.toLowerCase().includes(q) ||
        item.de.toLowerCase().includes(q) ||
        item.exampleEs.toLowerCase().includes(q)
      );
    });
  }, [learnedIds, levelFilter, query]);

  const unlockedGrammarLevels = useMemo(
    () =>
      LEVELS.filter(
        (l) => !l.comingSoon && isLevelUnlocked(l.order, LEVELS, state)
      ),
    [state]
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Vokabel- &amp; Satzbuch</Text>
        <View style={styles.segment}>
          <Pressable
            onPress={() => setTab('vocab')}
            style={[styles.segBtn, tab === 'vocab' && styles.segBtnActive]}
          >
            <Text
              style={[
                styles.segText,
                tab === 'vocab' && styles.segTextActive,
              ]}
            >
              Vokabeln ({learnedIds.size})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab('grammar')}
            style={[styles.segBtn, tab === 'grammar' && styles.segBtnActive]}
          >
            <Text
              style={[
                styles.segText,
                tab === 'grammar' && styles.segTextActive,
              ]}
            >
              Grammatik-Tipps
            </Text>
          </Pressable>
        </View>
      </View>

      {tab === 'vocab' ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={COLORS.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Spanisch, Deutsch oder Beispielsatz suchen…"
              placeholderTextColor={COLORS.subtle}
              style={styles.searchInput}
            />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {[
              { id: 'all', label: 'Alle' },
              { id: 'cefr-a1', label: 'A1' },
              { id: 'cefr-a2', label: 'A2' },
              ...LEVELS.map((lvl) => ({
                id: lvl.id,
                label: `${lvl.cefr} · L${lvl.order}`,
              })),
            ].map((f) => (
              <Pressable
                key={f.id}
                onPress={() => setLevelFilter(f.id)}
                style={[
                  styles.filterChip,
                  levelFilter === f.id && styles.filterChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    levelFilter === f.id && styles.filterTextActive,
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {filteredVocab.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Noch keine passenden Vokabeln</Text>
              <Text style={styles.emptySub}>
                {learnedIds.size === 0
                  ? 'Schließe deine erste Lektion ab, dann erscheinen alle gelernten Wörter hier mit Beispielsatz und Audio.'
                  : 'Probiere einen anderen Suchbegriff oder Level-Filter.'}
              </Text>
            </View>
          ) : (
            filteredVocab.map((item) => {
              const prog = state.vocabProgress[item.id];
              const mastery = prog?.masteryLevel ?? 0;
              return (
                <View key={item.id} style={styles.vocabCard}>
                  <View style={styles.vocabTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.vocabEs}>{item.es}</Text>
                      <Text style={styles.vocabDe}>{item.de}</Text>
                    </View>
                    <AudioButton text={item.exampleEs} compact />
                  </View>

                  <View style={styles.exampleBox}>
                    <Text style={styles.exampleEs}>{item.exampleEs}</Text>
                    <Text style={styles.exampleDe}>{item.exampleDe}</Text>
                  </View>

                  <Text style={styles.note}>{item.grammarNote}</Text>

                  <View style={styles.masteryRow}>
                    <Text style={styles.masteryLabel}>Beherrschung:</Text>
                    <View style={styles.dotsRow}>
                      {[0, 1, 2, 3, 4].map((step) => (
                        <View
                          key={step}
                          style={[
                            styles.dot,
                            step < mastery && styles.dotFilled,
                          ]}
                        />
                      ))}
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {unlockedGrammarLevels.map((lvl) => (
            <View key={lvl.id} style={styles.grammarSection}>
              <Text style={styles.grammarLevelTitle}>
                {lvl.cefr} · Level {lvl.order}: {lvl.title}
              </Text>
              {lvl.grammarTips.map((tip) => (
                <View key={tip.id} style={styles.grammarCard}>
                  <Text style={styles.grammarTitle}>{tip.title}</Text>
                  <Text style={styles.grammarSummary}>{tip.summaryDe}</Text>
                  <View style={styles.examplesList}>
                    {tip.examples.map((ex, i) => (
                      <View key={i} style={styles.grammarExampleRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.grammarExEs}>{ex.es}</Text>
                          <Text style={styles.grammarExDe}>{ex.de}</Text>
                        </View>
                        <AudioButton text={ex.es} compact />
                      </View>
                    ))}
                  </View>
                </View>
              ))}
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    minHeight: 0,
    backgroundColor: COLORS.surface,
  },
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.ink,
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADII.sm,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: COLORS.white,
  },
  segText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.muted,
  },
  segTextActive: {
    color: COLORS.ink,
    fontWeight: '800',
  },
  scroll: {
    padding: 16,
    gap: 12,
    paddingBottom: 36,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.ink,
  },
  filterRow: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.border,
    borderWidth: 1.5,
    borderRadius: RADII.pill,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  filterChipActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.muted,
  },
  filterTextActive: {
    color: COLORS.primaryEdge,
  },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 20,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink,
  },
  emptySub: {
    fontSize: 14,
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 20,
  },
  vocabCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 15,
    gap: 10,
  },
  vocabTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  vocabEs: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.ink,
  },
  vocabDe: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primaryEdge,
  },
  exampleBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: 10,
    gap: 2,
  },
  exampleEs: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
  },
  exampleDe: {
    fontSize: 13,
    color: COLORS.muted,
  },
  note: {
    fontSize: 13,
    color: COLORS.muted,
    lineHeight: 18,
  },
  masteryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  masteryLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 5,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.border,
  },
  dotFilled: {
    backgroundColor: COLORS.primary,
  },
  grammarSection: {
    gap: 10,
    marginBottom: 8,
  },
  grammarLevelTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.ink,
  },
  grammarCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 15,
    gap: 10,
  },
  grammarTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink,
  },
  grammarSummary: {
    fontSize: 14,
    color: COLORS.muted,
    lineHeight: 20,
  },
  examplesList: {
    gap: 8,
  },
  grammarExampleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: 10,
  },
  grammarExEs: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
  grammarExDe: {
    fontSize: 13,
    color: COLORS.muted,
  },
});
