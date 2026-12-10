import React from 'react';
import { Platform, Pressable, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { MotionConfig } from '../../config/ageProfiles';
import { COLORS, RADII, SHADOW_OFFSET } from '../../theme/tokens';

interface MinimalButtonProps {
  label: string;
  onPress: () => void;
  motion: MotionConfig;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  leftIcon?: React.ReactNode;
  accessibilityLabel?: string;
}

export const MinimalButton: React.FC<MinimalButtonProps> = ({
  label,
  onPress,
  motion,
  variant = 'primary',
  size = 'md',
  disabled = false,
  style,
  textStyle,
  leftIcon,
  accessibilityLabel,
}) => {
  const pressProgress = useSharedValue(0);
  const shadowOffset = variant === 'ghost' ? 0 : SHADOW_OFFSET.sm;

  const animateTo = (target: number) => {
    'worklet';
    if (motion.useTiming) {
      pressProgress.value = withTiming(target, {
        duration: motion.timingMs ?? 180,
        easing: Easing.out(Easing.cubic),
      });
    } else {
      pressProgress.value = withSpring(target, {
        damping: motion.damping,
        stiffness: motion.stiffness,
        mass: motion.mass,
      });
    }
  };

  const animatedStyle = useAnimatedStyle(() => {
    const translate = pressProgress.value * shadowOffset;
    const scale = 1 - pressProgress.value * (1 - motion.pressScale);
    return {
      transform: [
        { translateX: translate },
        { translateY: translate },
        { scale },
      ],
    };
  });

  const handlePressIn = () => {
    if (disabled) return;
    animateTo(1);
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const handlePressOut = () => {
    animateTo(0);
  };

  const bg =
    variant === 'primary'
      ? COLORS.ink
      : variant === 'secondary'
        ? COLORS.surface
        : 'transparent';

  const fg = variant === 'primary' ? COLORS.white : COLORS.ink;

  const paddingVertical = size === 'sm' ? 6 : size === 'lg' ? 14 : 10;
  const paddingHorizontal = size === 'sm' ? 10 : size === 'lg' ? 18 : 14;
  const fontSize = size === 'sm' ? 12 : size === 'lg' ? 16 : 14;

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={[
        styles.wrapper,
        {
          paddingRight: shadowOffset,
          paddingBottom: shadowOffset,
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}
    >
      {shadowOffset > 0 && (
        <View
          pointerEvents="none"
          style={[
            styles.shadowLayer,
            {
              top: shadowOffset,
              left: shadowOffset,
              right: 0,
              bottom: 0,
            },
          ]}
        />
      )}
      <Animated.View
        style={[
          styles.button,
          {
            backgroundColor: bg,
            borderWidth: variant === 'ghost' ? 0 : 1.5,
            paddingVertical,
            paddingHorizontal,
          },
          animatedStyle,
        ]}
      >
        {leftIcon}
        <Text style={[styles.label, { color: fg, fontSize }, textStyle]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    alignSelf: 'flex-start',
  },
  shadowLayer: {
    position: 'absolute',
    backgroundColor: COLORS.ink,
    borderRadius: RADII.sm,
  },
  button: {
    borderColor: COLORS.border,
    borderRadius: RADII.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  label: {
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
