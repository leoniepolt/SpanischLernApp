import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADII } from '../theme/colors';

interface ProgressHeaderProps {
  progress: number; // 0..1
  onClose: () => void;
  badgeText?: string;
  badgeTone?: 'green' | 'gold' | 'danger' | 'blue';
}

export const ProgressHeader: React.FC<ProgressHeaderProps> = ({
  progress,
  onClose,
  badgeText,
  badgeTone = 'green',
}) => {
  const clamped = Math.max(0, Math.min(1, progress));
  const barColor =
    badgeTone === 'gold'
      ? COLORS.gold
      : badgeTone === 'danger'
        ? COLORS.danger
        : badgeTone === 'blue'
          ? COLORS.audio
          : COLORS.primary;

  return (
    <View style={styles.container}>
      <Pressable
        onPress={onClose}
        style={styles.closeBtn}
        hitSlop={10}
        accessibilityLabel="Schließen"
      >
        <Ionicons name="close" size={26} color={COLORS.muted} />
      </Pressable>

      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${Math.round(clamped * 100)}%`, backgroundColor: barColor },
          ]}
        />
      </View>

      {badgeText ? (
        <View
          style={[
            styles.badge,
            badgeTone === 'gold' && { backgroundColor: COLORS.goldSoft },
            badgeTone === 'danger' && { backgroundColor: COLORS.dangerSoft },
            badgeTone === 'blue' && { backgroundColor: COLORS.audioSoft },
            badgeTone === 'green' && { backgroundColor: COLORS.primarySoft },
          ]}
        >
          <Text style={styles.badgeText}>{badgeText}</Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  closeBtn: {
    padding: 4,
  },
  track: {
    flex: 1,
    height: 12,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.border,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: RADII.pill,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.ink,
  },
});
