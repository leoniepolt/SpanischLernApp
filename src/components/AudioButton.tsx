import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { speakSpanish } from '../services/speechService';
import { useApp } from '../store/AppContext';
import { COLORS, RADII } from '../theme/colors';

interface AudioButtonProps {
  text: string;
  showSlow?: boolean;
  label?: string;
  compact?: boolean;
}

export const AudioButton: React.FC<AudioButtonProps> = ({
  text,
  showSlow = false,
  label,
  compact = false,
}) => {
  const { state } = useApp();

  const playNormal = () => {
    Haptics.selectionAsync().catch(() => {});
    speakSpanish(text, state.preferSlowAudio);
  };

  const playSlow = () => {
    Haptics.selectionAsync().catch(() => {});
    speakSpanish(text, true);
  };

  return (
    <View style={styles.row}>
      <Pressable
        onPress={playNormal}
        style={({ pressed }) => [
          styles.btn,
          compact && styles.btnCompact,
          pressed && styles.pressed,
        ]}
        accessibilityLabel={`Spanisch anhören: ${text}`}
      >
        <Ionicons
          name="volume-high"
          size={compact ? 18 : 22}
          color={COLORS.white}
        />
        {label ? <Text style={styles.label}>{label}</Text> : null}
      </Pressable>

      {showSlow ? (
        <Pressable
          onPress={playSlow}
          style={({ pressed }) => [styles.slowBtn, pressed && styles.pressed]}
          accessibilityLabel="Langsam anhören"
        >
          <Text style={styles.slowEmoji}>🐢</Text>
          <Text style={styles.slowText}>Langsam</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.audio,
    borderColor: COLORS.audioEdge,
    borderWidth: 1.5,
    borderBottomWidth: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.md,
  },
  btnCompact: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADII.sm,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ translateY: 1 }],
  },
  label: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
  },
  slowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.audioSoft,
    borderColor: COLORS.audio,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: RADII.md,
  },
  slowEmoji: {
    fontSize: 15,
  },
  slowText: {
    color: COLORS.audioEdge,
    fontWeight: '700',
    fontSize: 13,
  },
});
