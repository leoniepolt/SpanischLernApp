import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { COLORS, RADII } from '../theme/colors';

const SPANISH_CHARS = ['á', 'é', 'í', 'ó', 'ú', 'ü', 'ñ', '¿', '¡'];

interface AccentKeyboardBarProps {
  onInsert: (char: string) => void;
}

export const AccentKeyboardBar: React.FC<AccentKeyboardBarProps> = ({
  onInsert,
}) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="always"
    >
      {SPANISH_CHARS.map((ch) => (
        <Pressable
          key={ch}
          onPress={() => onInsert(ch)}
          style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}
        >
          <Text style={styles.chipText}>{ch}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 6,
  },
  chip: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.borderDark,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderRadius: RADII.sm,
    minWidth: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  chipPressed: {
    backgroundColor: COLORS.audioSoft,
    borderColor: COLORS.audio,
  },
  chipText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.ink,
  },
});
