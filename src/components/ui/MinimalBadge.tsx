import React from 'react';
import { StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { COLORS, FONTS, RADII } from '../../theme/tokens';

interface MinimalBadgeProps {
  label: string;
  tone?: 'neutral' | 'dark' | 'accent' | 'success' | 'danger';
  mono?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export const MinimalBadge: React.FC<MinimalBadgeProps> = ({
  label,
  tone = 'neutral',
  mono = true,
  style,
  textStyle,
}) => {
  const bg =
    tone === 'dark'
      ? COLORS.ink
      : tone === 'accent'
        ? '#EFF6FF'
        : tone === 'success'
          ? '#F0FDF4'
          : tone === 'danger'
            ? '#FEF2F2'
            : COLORS.surfaceMuted;

  const borderColor =
    tone === 'accent'
      ? COLORS.accent
      : tone === 'success'
        ? COLORS.success
        : tone === 'danger'
          ? COLORS.danger
          : COLORS.borderSubtle;

  const color =
    tone === 'dark'
      ? COLORS.white
      : tone === 'accent'
        ? COLORS.accent
        : tone === 'success'
          ? COLORS.success
          : tone === 'danger'
            ? COLORS.danger
            : COLORS.inkSecondary;

  return (
    <View style={[styles.badge, { backgroundColor: bg, borderColor }, style]}>
      <Text
        style={[
          styles.text,
          { color, fontFamily: mono ? FONTS.mono : undefined },
          textStyle,
        ]}
      >
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADII.sm,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
});
