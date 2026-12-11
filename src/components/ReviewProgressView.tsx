import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { AgeProfile, MotionConfig } from '../config/ageProfiles';
import { COLORS, FONTS, RADII, SPACING } from '../theme/tokens';
import { Priority, TodoItem } from '../types/todo';
import {
  addDaysToKey,
  formatReadableDate,
  getLast7Days,
  toLocalDateKey,
} from '../utils/date';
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
  const [rangeDays, setRangeDays] = useState<number | null>(7); // null = All time

  const total = tasks.length;
  const doneTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.done)
        .sort((a, b) => (b.completedAt ?? b.createdAt) - (a.completedAt ?? a.createdAt)),
    [tasks]
  );

  const todayKey = toLocalDateKey();
  const windowStartKey = rangeDays !== null ? addDaysToKey(todayKey, -(rangeDays - 1)) : null;

  const timelineTasks = useMemo(() => {
    if (!windowStartKey) return doneTasks;
    return doneTasks.filter((t) => {
      const key = t.completedAt
        ? toLocalDateKey(new Date(t.completedAt))
        : (t.dueDate ?? toLocalDateKey(new Date(t.createdAt)));
      return key >= windowStartKey && key <= todayKey;
    });
  }, [doneTasks, windowStartKey, todayKey]);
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
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.eyebrow}>REVIEW TIMELINE ({timelineTasks.length})</Text>
            <Text style={styles.rangeWindowLabel}>
              {rangeDays === null
                ? 'All time'
                : rangeDays === 1
                  ? 'Today only'
                  : `Last ${rangeDays} days (${formatReadableDate(windowStartKey!)} – Today)`}
            </Text>
          </View>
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

        <View style={styles.rangeControls}>
          <View style={styles.rangePresets}>
            {(
              [
                { label: '1d', days: 1 },
                { label: '7d', days: 7 },
                { label: '14d', days: 14 },
                { label: '30d', days: 30 },
                { label: 'All', days: null },
              ] as const
            ).map((preset) => {
              const active = rangeDays === preset.days;
              return (
                <Pressable
                  key={preset.label}
                  onPress={() => setRangeDays(preset.days)}
                  style={[styles.rangePill, active && styles.rangePillActive]}
                >
                  <Text style={[styles.rangeText, active && styles.rangeTextActive]}>
                    {preset.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.rangeStepRow}>
            <Pressable
              onPress={() => setRangeDays((d) => Math.max(1, (d ?? 7) - 1))}
              style={styles.stepBtn}
            >
              <Text style={styles.stepBtnText}>-1d</Text>
            </Pressable>
            <Pressable
              onPress={() => setRangeDays((d) => Math.min(90, (d ?? 7) + 1))}
              style={styles.stepBtn}
            >
              <Text style={styles.stepBtnText}>+1d</Text>
            </Pressable>
          </View>
        </View>

        {timelineTasks.length === 0 ? (
          <Text style={styles.emptyLog}>No completed tasks in this window.</Text>
        ) : (
          <View style={styles.timelineList}>
            {timelineTasks.map((t, idx) => {
              const ts = t.completedAt ?? t.createdAt;
              const dt = new Date(ts);
              const dateLabel = formatReadableDate(toLocalDateKey(dt));
              const timeLabel = dt.toLocaleTimeString(undefined, {
                hour: '2-digit',
                minute: '2-digit',
              });
              const isLast = idx === timelineTasks.length - 1;
              return (
                <View key={t.id} style={styles.timelineItem}>
                  <View style={styles.timelineRail}>
                    <View style={styles.timelineNode} />
                    {!isLast && <View style={styles.timelineLine} />}
                  </View>

                  <View style={styles.timelineBody}>
                    <Text style={styles.timelineTime}>
                      {dateLabel} · {timeLabel}
                    </Text>
                    <View style={styles.timelineTitleRow}>
                      <Text numberOfLines={2} style={styles.logTitle}>
                        {t.title}
                      </Text>
                      <MinimalBadge label={t.tag.toUpperCase()} tone="neutral" />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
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
  rangeWindowLabel: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  rangeControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    flexWrap: 'wrap',
  },
  rangePresets: {
    flexDirection: 'row',
    gap: 5,
  },
  rangePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    backgroundColor: COLORS.surfaceMuted,
  },
  rangePillActive: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  rangeText: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  rangeTextActive: {
    color: COLORS.white,
  },
  rangeStepRow: {
    flexDirection: 'row',
    gap: 5,
  },
  stepBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADII.sm,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.surface,
  },
  stepBtnText: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.ink,
  },
  timelineList: {
    gap: 0,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  timelineRail: {
    width: 14,
    alignItems: 'center',
  },
  timelineNode: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.ink,
    marginTop: 4,
  },
  timelineLine: {
    width: 1.5,
    flex: 1,
    backgroundColor: COLORS.borderSubtle,
    marginTop: 3,
  },
  timelineBody: {
    flex: 1,
    paddingBottom: SPACING.md,
    gap: 3,
  },
  timelineTime: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.inkMuted,
  },
  timelineTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  logTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.ink,
  },
});
