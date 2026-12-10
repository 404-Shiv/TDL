import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { AgeProfile } from '../config/ageProfiles';
import { COLORS, FONTS, RADII, SPACING } from '../theme/tokens';
import { Priority, TodoItem } from '../types/todo';
import {
  formatReadableDate,
  getMonthGrid,
  getMonthLabel,
  toLocalDateKey,
} from '../utils/date';
import { QuickAddBar } from './QuickAddBar';
import { TaskRow } from './TaskRow';
import { MinimalButton } from './ui/MinimalButton';
import { MinimalCard } from './ui/MinimalCard';

interface CalendarViewProps {
  profile: AgeProfile;
  tasks: TodoItem[];
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  onAddTask: (title: string, priority: Priority) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onPressTask: (item: TodoItem) => void;
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export const CalendarView: React.FC<CalendarViewProps> = ({
  profile,
  tasks,
  selectedDate,
  onSelectDate,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onPressTask,
}) => {
  const todayKey = toLocalDateKey();
  const [initY, initM] = selectedDate.split('-').map(Number);
  const [viewYear, setViewYear] = useState(initY || new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState((initM ? initM - 1 : new Date().getMonth()));

  const cells = useMemo(() => getMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const tasksByDate = useMemo(() => {
    const map: Record<string, { active: number; done: number }> = {};
    for (const t of tasks) {
      const key = t.dueDate ?? toLocalDateKey(new Date(t.createdAt));
      if (!map[key]) map[key] = { active: 0, done: 0 };
      if (t.done) map[key].done += 1;
      else map[key].active += 1;
    }
    return map;
  }, [tasks]);

  const selectedTasks = useMemo(
    () =>
      tasks.filter((t) => {
        const key = t.dueDate ?? toLocalDateKey(new Date(t.createdAt));
        return key === selectedDate;
      }),
    [tasks, selectedDate]
  );

  const goMonth = (delta: number) => {
    const dt = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
  };

  const jumpToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    onSelectDate(toLocalDateKey(now));
  };

  return (
    <FlatList
      data={selectedTasks}
      keyExtractor={(item) => item.id}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.listContent}
      ListHeaderComponent={
        <View style={styles.headerStack}>
          <MinimalCard borderWidth={profile.borderWidth} shadowOffset={3} contentStyle={styles.calCard}>
            <View style={styles.monthBar}>
              <Pressable onPress={() => goMonth(-1)} style={styles.navBtn} hitSlop={8}>
                <Text style={styles.navBtnText}>←</Text>
              </Pressable>

              <View style={styles.monthTitleWrap}>
                <Text style={styles.eyebrow}>CALENDAR</Text>
                <Text style={[styles.monthTitle, { fontSize: Math.round(17 * profile.typographyScale) }]}>
                  {getMonthLabel(viewYear, viewMonth)}
                </Text>
              </View>

              <View style={styles.monthActions}>
                {selectedDate !== todayKey && (
                  <MinimalButton
                    label="Today"
                    size="sm"
                    variant="secondary"
                    motion={profile.motion}
                    onPress={jumpToday}
                  />
                )}
                <Pressable onPress={() => goMonth(1)} style={styles.navBtn} hitSlop={8}>
                  <Text style={styles.navBtnText}>→</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS.map((w, idx) => (
                <Text key={`${w}-${idx}`} style={styles.weekLabel}>
                  {w}
                </Text>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map((cell) => {
                const isSelected = cell.dateKey === selectedDate;
                const isToday = cell.dateKey === todayKey;
                const counts = tasksByDate[cell.dateKey];
                return (
                  <Pressable
                    key={cell.dateKey}
                    onPress={() => onSelectDate(cell.dateKey)}
                    style={[
                      styles.dayCell,
                      isToday && !isSelected && styles.dayToday,
                      isSelected && styles.daySelected,
                      !cell.inCurrentMonth && styles.dayOutside,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayNum,
                        isSelected && styles.dayNumSelected,
                        !cell.inCurrentMonth && !isSelected && styles.dayNumOutside,
                      ]}
                    >
                      {cell.dayNumber}
                    </Text>

                    <View style={styles.dotRow}>
                      {counts && counts.active > 0 && (
                        <View
                          style={[
                            styles.dot,
                            { backgroundColor: isSelected ? COLORS.white : COLORS.ink },
                          ]}
                        />
                      )}
                      {counts && counts.done > 0 && (
                        <View
                          style={[
                            styles.dot,
                            {
                              backgroundColor: isSelected ? '#A1A1AA' : COLORS.inkMuted,
                            },
                          ]}
                        />
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </MinimalCard>

          <View style={styles.dayHeaderRow}>
            <Text style={[styles.dayHeaderTitle, { fontSize: Math.round(16 * profile.typographyScale) }]}>
              {formatReadableDate(selectedDate)}
            </Text>
            <Text style={styles.dayHeaderMeta}>
              {selectedTasks.length} {selectedTasks.length === 1 ? 'TASK' : 'TASKS'}
            </Text>
          </View>

          <QuickAddBar profile={profile} onAdd={onAddTask} />
        </View>
      }
      renderItem={({ item }) => (
        <TaskRow
          item={item}
          profile={profile}
          onToggle={onToggleTask}
          onDelete={onDeleteTask}
          onPress={onPressTask}
        />
      )}
      ListEmptyComponent={
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>No tasks scheduled for {formatReadableDate(selectedDate)}.</Text>
        </View>
      }
    />
  );
};

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: 96,
    gap: SPACING.sm,
  },
  headerStack: {
    gap: SPACING.md,
    marginBottom: SPACING.xs,
  },
  calCard: {
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  monthTitleWrap: {
    flex: 1,
    alignItems: 'center',
  },
  eyebrow: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.inkMuted,
    letterSpacing: 0.7,
  },
  monthTitle: {
    fontWeight: '700',
    color: COLORS.ink,
    marginTop: 1,
  },
  monthActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: RADII.sm,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.ink,
  },
  weekRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  weekLabel: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FONTS.mono,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkMuted,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADII.sm,
    gap: 3,
  },
  dayToday: {
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.surfaceMuted,
  },
  daySelected: {
    backgroundColor: COLORS.ink,
  },
  dayOutside: {
    opacity: 0.35,
  },
  dayNum: {
    fontFamily: FONTS.mono,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.ink,
  },
  dayNumSelected: {
    color: COLORS.white,
    fontWeight: '700',
  },
  dayNumOutside: {
    color: COLORS.inkMuted,
  },
  dotRow: {
    flexDirection: 'row',
    gap: 3,
    height: 5,
    alignItems: 'center',
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  dayHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  dayHeaderTitle: {
    fontWeight: '700',
    color: COLORS.ink,
  },
  dayHeaderMeta: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkMuted,
  },
  emptyBox: {
    paddingVertical: 32,
    alignItems: 'center',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.borderSubtle,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.inkMuted,
    textAlign: 'center',
  },
});
