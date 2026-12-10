import React, { useEffect, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { AgeProfile, MotionConfig } from '../config/ageProfiles';
import { COLORS, FONTS, RADII, SPACING } from '../theme/tokens';
import { Priority, TodoItem } from '../types/todo';
import { getLast7Days, toLocalDateKey } from '../utils/date';
import { MinimalBadge } from './ui/MinimalBadge';
import { MinimalButton } from './ui/MinimalButton';
import { MinimalCard } from './ui/MinimalCard';

interface ReviewProgressViewProps {
  profile: AgeProfile;
  tasks: TodoItem[];
  completedCountTotal: number;
  onClearCompleted: () => void;
}

const AnimatedBarFill: React.FC<{ ratio: number; motion: MotionConfig; vertical?: boolean }> = ({
  ratio,
  motion,
  vertical = false,
}) => {
  const clamped = Math.max(0, Math.min(1, ratio));
  const progress = useSharedValue(clamped);

  useEffect(() => {
    progress.value = withSpring(clamped, {
      damping: motion.damping,
      stiffness: motion.stiffness,
      mass: motion.mass,
    });
  }, [clamped, motion, progress]);

  const animStyle = useAnimatedStyle(() =>
    vertical
      ? { height: `${Math.round(progress.value * 100)}%` }
      : { width: `${Math.round(progress.value * 100)}%` }
  );

  return <Animated.View style={[vertical ? styles.vBarFill : styles.hBarFill, animStyle]} />;
};

export const ReviewProgressView: React.FC<ReviewProgressViewProps> = ({
  profile,
  tasks,
  completedCountTotal,
  onClearCompleted,
}) => {
  const total = tasks.length;
  const doneTasks = useMemo(() => tasks.filter((t) => t.done), [tasks]);
  const doneCount = doneTasks.length;
  const activeCount = total - doneCount;
  const rate = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  const last7Days = useMemo(() => getLast7Days(), []);

  const weeklyCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const day of last7Days) counts[day.dateKey] = 0;

    for (const t of doneTasks) {
      const key = t.completedAt
        ? toLocalDateKey(new Date(t.completedAt))
        : (t.dueDate ?? toLocalDateKey(new Date(t.createdAt)));
      if (key in counts) counts[key] += 1;
    }
    return counts;
  }, [doneTasks, last7Days]);

  const maxWeekly = useMemo(
    () => Math.max(1, ...Object.values(weeklyCounts)),
    [weeklyCounts]
  );

  const priorityStats = useMemo(() => {
    const levels: Priority[] = ['high', 'med', 'low'];
    return levels.map((level) => {
      const subset = tasks.filter((t) => t.priority === level);
      const completed = subset.filter((t) => t.done).length;
      return {
        level,
        total: subset.length,
        completed,
        ratio: subset.length > 0 ? completed / subset.length : 0,
      };
    });
  }, [tasks]);

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
      <MinimalCard borderWidth={profile.borderWidth} shadowOffset={3} contentStyle={styles.card}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.eyebrow}>PROGRESS REVIEW</Text>
            <Text style={[styles.heading, { fontSize: Math.round(22 * profile.typographyScale) }]}>
              {rate}% Complete
            </Text>
          </View>
          <MinimalBadge label={`${profile.rewardLabel}: ${completedCountTotal}`} tone="dark" />
        </View>

        <View style={styles.hBarTrack}>
          <AnimatedBarFill ratio={total > 0 ? doneCount / total : 0} motion={profile.motion} />
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>DONE</Text>
            <Text style={styles.metricVal}>{doneCount}</Text>
          </View>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>ACTIVE</Text>
            <Text style={styles.metricVal}>{activeCount}</Text>
          </View>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>TOTAL</Text>
            <Text style={styles.metricVal}>{total}</Text>
          </View>
        </View>
      </MinimalCard>

      <MinimalCard borderWidth={profile.borderWidth} shadowOffset={3} contentStyle={styles.card}>
        <Text style={styles.eyebrow}>7-DAY COMPLETION</Text>
        <View style={styles.chartRow}>
          {last7Days.map((day) => {
            const count = weeklyCounts[day.dateKey] ?? 0;
            return (
              <View key={day.dateKey} style={styles.chartCol}>
                <Text style={styles.chartCount}>{count}</Text>
                <View style={styles.vBarTrack}>
                  <AnimatedBarFill
                    ratio={count / maxWeekly}
                    motion={profile.motion}
                    vertical
                  />
                </View>
                <Text style={styles.chartDay}>{day.shortLabel}</Text>
              </View>
            );
          })}
        </View>
      </MinimalCard>

      <MinimalCard borderWidth={profile.borderWidth} shadowOffset={3} contentStyle={styles.card}>
        <Text style={styles.eyebrow}>PRIORITY BREAKDOWN</Text>
        <View style={styles.priorityList}>
          {priorityStats.map((stat) => (
            <View key={stat.level} style={styles.priorityRow}>
              <View style={styles.rowBetween}>
                <Text style={styles.priorityLabel}>{stat.level.toUpperCase()}</Text>
                <Text style={styles.priorityMeta}>
                  {stat.completed}/{stat.total}
                </Text>
              </View>
              <View style={styles.hBarTrack}>
                <AnimatedBarFill ratio={stat.ratio} motion={profile.motion} />
              </View>
            </View>
          ))}
        </View>
      </MinimalCard>

      <MinimalCard borderWidth={profile.borderWidth} shadowOffset={3} contentStyle={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.eyebrow}>COMPLETED LOG ({doneCount})</Text>
          {doneCount > 0 && (
            <MinimalButton
              label="Clear Done"
              size="sm"
              variant="secondary"
              motion={profile.motion}
              onPress={onClearCompleted}
            />
          )}
        </View>

        {doneTasks.length === 0 ? (
          <Text style={styles.emptyLog}>Complete a task to see it logged here.</Text>
        ) : (
          <View style={styles.logList}>
            {doneTasks.slice(0, 8).map((t) => (
              <View key={t.id} style={styles.logRow}>
                <Text style={styles.logCheck}>✓</Text>
                <Text numberOfLines={1} style={styles.logTitle}>
                  {t.title}
                </Text>
                <MinimalBadge label={t.tag.toUpperCase()} tone="neutral" />
              </View>
            ))}
          </View>
        )}
      </MinimalCard>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: {
    gap: SPACING.md,
    paddingBottom: 96,
  },
  card: {
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  eyebrow: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkMuted,
    letterSpacing: 0.7,
  },
  heading: {
    fontWeight: '800',
    color: COLORS.ink,
    marginTop: 2,
  },
  hBarTrack: {
    height: 8,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderColor: COLORS.ink,
    overflow: 'hidden',
  },
  hBarFill: {
    height: '100%',
    backgroundColor: COLORS.ink,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  metricBox: {
    flex: 1,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
  },
  metricLabel: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.inkMuted,
  },
  metricVal: {
    fontFamily: FONTS.mono,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.ink,
    marginTop: 2,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 112,
    paddingTop: SPACING.sm,
    gap: SPACING.sm,
  },
  chartCol: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
    height: '100%',
    justifyContent: 'flex-end',
  },
  chartCount: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.inkMuted,
  },
  vBarTrack: {
    width: '100%',
    maxWidth: 24,
    flex: 1,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.ink,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  vBarFill: {
    width: '100%',
    backgroundColor: COLORS.ink,
  },
  chartDay: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.ink,
  },
  priorityList: {
    gap: SPACING.sm,
  },
  priorityRow: {
    gap: 5,
  },
  priorityLabel: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.ink,
  },
  priorityMeta: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  emptyLog: {
    fontSize: 13,
    color: COLORS.inkMuted,
  },
  logList: {
    gap: SPACING.xs,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  logCheck: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.success,
  },
  logTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.ink,
  },
});
