import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { AgeProfile } from '../config/ageProfiles';
import { COLORS, FONTS, RADII, SPACING } from '../theme/tokens';
import { MinimalCard } from './ui/MinimalCard';

interface SummaryHeaderCardProps {
  profile: AgeProfile;
  totalCount: number;
  doneCount: number;
  completedCountTotal: number;
  waterReminderEnabled: boolean;
  onPressAgeSwitch: () => void;
  onToggleWaterReminder: () => void;
}

export const SummaryHeaderCard: React.FC<SummaryHeaderCardProps> = ({
  profile,
  totalCount,
  doneCount,
  completedCountTotal,
  waterReminderEnabled,
  onPressAgeSwitch,
  onToggleWaterReminder,
}) => {
  const ratio = totalCount > 0 ? doneCount / totalCount : 0;
  const progress = useSharedValue(ratio);

  useEffect(() => {
    if (profile.motion.useTiming) {
      progress.value = withTiming(ratio, {
        duration: profile.motion.timingMs ?? 240,
        easing: Easing.out(Easing.cubic),
      });
    } else {
      progress.value = withSpring(ratio, {
        damping: profile.motion.damping,
        stiffness: profile.motion.stiffness,
        mass: profile.motion.mass,
      });
    }
  }, [ratio, profile, progress]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.round(progress.value * 100)}%`,
  }));

  const activeCount = totalCount - doneCount;

  return (
    <View style={styles.container}>
      <View style={styles.topSettingsBar}>
        <Pressable
          onPress={onToggleWaterReminder}
          accessibilityRole="button"
          accessibilityLabel="Toggle hourly drink water reminder"
          style={[styles.agePill, waterReminderEnabled && styles.waterPillOn]}
        >
          <Text style={[styles.agePillText, waterReminderEnabled && styles.waterPillTextOn]}>
            {waterReminderEnabled ? 'Water 1h' : 'Water Off'}
          </Text>
        </Pressable>

        <Pressable
          onPress={onPressAgeSwitch}
          accessibilityRole="button"
          accessibilityLabel="Change age pace profile"
          style={styles.agePill}
        >
          <Text style={styles.agePillText}>{profile.label}</Text>
        </Pressable>
      </View>

      <MinimalCard
        borderWidth={profile.borderWidth}
        shadowOffset={2}
        contentStyle={styles.cardContent}
      >
        <View style={styles.topRow}>
          <Text style={[styles.title, { fontSize: Math.round(16 * profile.typographyScale) }]}>
            Today’s List
          </Text>
          <Text style={styles.inlineStats}>
            {activeCount} active · {doneCount}/{totalCount} done · {profile.rewardLabel.toLowerCase()} {completedCountTotal}
          </Text>
        </View>

        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, fillStyle]} />
        </View>
      </MinimalCard>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  topSettingsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  cardContent: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: 6,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  title: {
    fontWeight: '700',
    color: COLORS.ink,
    letterSpacing: -0.3,
  },
  inlineStats: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.inkMuted,
  },
  agePill: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: RADII.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  waterPillOn: {
    backgroundColor: COLORS.ink,
  },
  waterPillTextOn: {
    color: COLORS.white,
  },
  agePillText: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.ink,
  },
  progressTrack: {
    height: 5,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderColor: COLORS.ink,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.ink,
  },
});
