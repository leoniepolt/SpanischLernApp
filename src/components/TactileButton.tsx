import * as Haptics from 'expo-haptics';
import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { COLORS, RADII } from '../theme/colors';

export type TactileVariant = 'primary' | 'secondary' | 'gold' | 'danger' | 'outline';

interface TactileButtonProps {
  title: string;
  onPress: () => void;
  variant?: TactileVariant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  icon?: React.ReactNode;
}

const VARIANT_STYLES: Record<
  TactileVariant,
  { bg: string; edge: string; text: string }
> = {
  primary: { bg: COLORS.primary, edge: COLORS.primaryEdge, text: COLORS.white },
  secondary: { bg: COLORS.audio, edge: COLORS.audioEdge, text: COLORS.white },
  gold: { bg: COLORS.gold, edge: COLORS.goldEdge, text: COLORS.ink },
  danger: { bg: COLORS.danger, edge: COLORS.dangerEdge, text: COLORS.white },
  outline: { bg: COLORS.white, edge: COLORS.borderDark, text: COLORS.ink },
};

export const TactileButton: React.FC<TactileButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  style,
  icon,
}) => {
  const palette = VARIANT_STYLES[variant];

  const handlePress = () => {
    if (disabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: disabled ? COLORS.border : palette.bg,
          borderColor: disabled ? COLORS.borderDark : palette.edge,
          borderBottomWidth: pressed && !disabled ? 2 : 5,
          transform: [{ translateY: pressed && !disabled ? 3 : 0 }],
        },
        variant === 'outline' && !disabled && styles.outlineBorder,
        style,
      ]}
    >
      {icon}
      <Text
        style={[
          styles.label,
          { color: disabled ? COLORS.subtle : palette.text },
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderBottomWidth: 5,
  },
  outlineBorder: {
    borderColor: COLORS.borderDark,
  },
  label: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
