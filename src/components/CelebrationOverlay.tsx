import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { AgeProfile } from '../config/ageProfiles';
import { COLORS, FONTS, RADII } from '../theme/tokens';

interface CelebrationOverlayProps {
  triggerKey: number;
  message: string;
  profile: AgeProfile;
}

const PARTICLE_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

const ParticleDot: React.FC<{ angleDeg: number; triggerKey: number; active: boolean }> = ({
  angleDeg,
  triggerKey,
  active,
}) => {
  const progress = useSharedValue(0);
  const rad = (angleDeg * Math.PI) / 180;
  const distance = 42;

  useEffect(() => {
    if (!active || triggerKey === 0) return;
    progress.value = 0;
    progress.value = withSequence(
      withSpring(1, { damping: 11, stiffness: 200 }),
      withDelay(180, withTiming(0, { duration: 220 }))
    );
  }, [triggerKey, active, progress]);

  const style = useAnimatedStyle(() => {
    const x = Math.cos(rad) * distance * progress.value;
    const y = Math.sin(rad) * distance * progress.value;
    return {
      opacity: progress.value,
      transform: [{ translateX: x }, { translateY: y }, { scale: 0.6 + progress.value * 0.6 }],
    };
  });

  return <Animated.View style={[styles.dot, style]} />;
};

export const CelebrationOverlay: React.FC<CelebrationOverlayProps> = ({
  triggerKey,
  message,
  profile,
}) => {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(16);
  const scale = useSharedValue(0.92);

  useEffect(() => {
    if (triggerKey === 0) return;

    opacity.value = 0;
    translateY.value = profile.motion.useTiming ? 8 : 16;
    scale.value = profile.motion.useTiming ? 1 : 0.9;

    if (profile.motion.useTiming) {
      opacity.value = withSequence(
        withTiming(1, { duration: 200, easing: Easing.out(Easing.quad) }),
        withDelay(1400, withTiming(0, { duration: 240 }))
      );
      translateY.value = withTiming(0, { duration: 200, easing: Easing.out(Easing.quad) });
    } else {
      opacity.value = withSequence(
        withTiming(1, { duration: 140 }),
        withDelay(1100, withTiming(0, { duration: 200 }))
      );
      translateY.value = withSpring(0, {
        damping: profile.motion.damping,
        stiffness: profile.motion.stiffness,
      });
      scale.value = withSpring(1, {
        damping: profile.motion.damping,
        stiffness: profile.motion.stiffness,
      });
    }
  }, [triggerKey, profile, opacity, translateY, scale]);

  const pillStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  if (triggerKey === 0) return null;

  const showParticles = profile.celebrationType === 'stars';

  return (
    <View pointerEvents="none" style={styles.container}>
      {showParticles && (
        <View style={styles.particlesAnchor}>
          {PARTICLE_ANGLES.map((angle) => (
            <ParticleDot key={angle} angleDeg={angle} triggerKey={triggerKey} active={showParticles} />
          ))}
        </View>
      )}
      <Animated.View style={[styles.pill, pillStyle]}>
        <Text style={styles.pillText}>{message}</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 92,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 50,
  },
  particlesAnchor: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.ink,
  },
  pill: {
    backgroundColor: COLORS.ink,
    borderRadius: RADII.pill,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
  },
  pillText: {
    color: COLORS.white,
    fontFamily: FONTS.mono,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
