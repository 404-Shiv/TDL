import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { COLORS, RADII, SHADOW_OFFSET } from '../../theme/tokens';

interface MinimalCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  backgroundColor?: string;
  shadowOffset?: number;
  borderWidth?: number;
  radius?: number;
}

/**
 * Minimalist bordered card with a crisp layered offset shadow.
 * Uses an explicit background View instead of Android elevation
 * so shadows stay razor-sharp on all Android devices.
 */
export const MinimalCard: React.FC<MinimalCardProps> = ({
  children,
  style,
  contentStyle,
  backgroundColor = COLORS.surface,
  shadowOffset = SHADOW_OFFSET.md,
  borderWidth = 1.5,
  radius = RADII.md,
}) => {
  return (
    <View style={[styles.wrapper, { paddingRight: shadowOffset, paddingBottom: shadowOffset }, style]}>
      <View
        pointerEvents="none"
        style={[
          styles.shadowLayer,
          {
            top: shadowOffset,
            left: shadowOffset,
            right: 0,
            bottom: 0,
            borderRadius: radius,
          },
        ]}
      />
      <View
        style={[
          styles.card,
          {
            backgroundColor,
            borderWidth,
            borderRadius: radius,
          },
          contentStyle,
        ]}
      >
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
  },
  shadowLayer: {
    position: 'absolute',
    backgroundColor: COLORS.ink,
  },
  card: {
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
});
