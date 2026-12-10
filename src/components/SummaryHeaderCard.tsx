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
import { MinimalBadge } from './ui/MinimalBadge';
import { MinimalCard } from './ui/MinimalCard';

interface SummaryHeaderCardProps {
  profile: AgeProfile;
  totalCount: number;
  doneCount: number;
  completedCountTotal: number;
  onPressAgeSwitch: () => void;
}

export const SummaryHeaderCard: React.FC<SummaryHeaderCardProps> = ({
  profile,
  totalCount,
  doneCount,
  completedCountTotal,
  onPressAgeSwitch,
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
    <MinimalCard
      borderWidth={profile.borderWidth}
      shadowOffset={3}
      contentStyle={styles.cardContent}
    >
      <View style={styles.topRow}>
        <View style={styles.titleBlock}>
          <Text style={[styles.eyebrow, { fontSize: Math.round(11 * profile.typographyScale) }]}>
            SUMMARY
          </Text>
          <Text style={[styles.title, { fontSize: Math.round(22 * profile.typographyScale) }]}>
            Today’s List
          </Text>
        </View>

        <Pressable
          onPress={onPressAgeSwitch}
          accessibilityRole="button"
          accessibilityLabel="Change age pace profile"
          style={styles.agePill}
        >
          <Text style={styles.agePillText}>
            {profile.label} · {profile.ageRange}
          </Text>
        </Pressable>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>ACTIVE</Text>
          <Text style={[styles.statValue, { fontSize: Math.round(16 * profile.typographyScale) }]}>
            {activeCount}
          </Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>TODAY</Text>
          <Text style={[styles.statValue, { fontSize: Math.round(16 * profile.typographyScale) }]}>
            {doneCount}/{totalCount}
          </Text>
        </View>
        <View style={styles.statDivider} />
        <View style={[styles.statBox, styles.rewardBox]}>
          <Text numberOfLines={1} style={styles.statLabel}>
            {profile.rewardLabel}
          </Text>
          <View style={styles.rewardRow}>
            <Text style={[styles.statValue, styles.rewardValue, { fontSize: Math.round(16 * profile.typographyScale) }]}>
              {completedCountTotal}
            </Text>
            <MinimalBadge label={profile.tagline} tone="neutral" mono={false} />
          </View>
        </View>
      </View>

      <View style={styles.progressTrack}>
        <Animated.View style={[styles.progressFill, fillStyle]} />
      </View>
    </MinimalCard>
  );
};

const styles = StyleSheet.create({
  cardContent: {
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  titleBlock: {
    flex: 1,
  },
  eyebrow: {
    fontFamily: FONTS.mono,
    fontWeight: '600',
    color: COLORS.inkMuted,
    letterSpacing: 0.8,
  },
  title: {
    fontWeight: '700',
    color: COLORS.ink,
    letterSpacing: -0.5,
    marginTop: 2,
  },
  agePill: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: RADII.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  agePillText: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.ink,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
  },
  statBox: {
    flex: 0.8,
  },
  rewardBox: {
    flex: 1.5,
  },
  statDivider: {
    width: 1,
    height: 26,
    backgroundColor: COLORS.borderSubtle,
    marginHorizontal: SPACING.sm,
  },
  statLabel: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.inkMuted,
    letterSpacing: 0.5,
  },
  statValue: {
    fontFamily: FONTS.mono,
    fontWeight: '700',
    color: COLORS.ink,
    marginTop: 2,
  },
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    rowGap: 4,
    flexWrap: 'wrap',
    marginTop: 2,
  },
  rewardValue: {
    marginTop: 0,
  },
  progressTrack: {
    height: 7,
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
