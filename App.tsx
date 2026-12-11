import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AgeOnboardingModal } from './src/components/AgeOnboardingModal';
import { CalendarView } from './src/components/CalendarView';
import { CelebrationOverlay } from './src/components/CelebrationOverlay';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { QuickAddBar } from './src/components/QuickAddBar';
import { ReviewProgressView } from './src/components/ReviewProgressView';
import { StudyModeView } from './src/components/StudyModeView';
import { SummaryHeaderCard } from './src/components/SummaryHeaderCard';
import { TaskDetailModal } from './src/components/TaskDetailModal';
import { TaskRow } from './src/components/TaskRow';
import { MinimalButton } from './src/components/ui/MinimalButton';
import { AGE_PROFILES } from './src/config/ageProfiles';
import {
  cancelHourlyWaterReminder,
  cancelStudyEndNotification,
  cancelTaskNotification,
  initNotifications,
  scheduleHourlyWaterReminder,
  scheduleStudyEndNotification,
  scheduleTaskNotification,
  sendTestPopupNotification,
} from './src/services/notifications';
import { useTodoStore } from './src/store/useTodoStore';
import { COLORS, FONTS, RADII, SPACING } from './src/theme/tokens';
import { AppTab, FilterMode, Priority } from './src/types/todo';

const TABS: { id: AppTab; label: string }[] = [
  { id: 'tasks', label: 'Tasks' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'review', label: 'Review' },
  { id: 'study', label: 'Study' },
];

const FILTERS: { id: FilterMode; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'done', label: 'Done' },
];

function MainScreen() {
  const {
    ageGroup,
    hasOnboarded,
    waterReminderEnabled,
    studyLockUntil,
    studyMinutes,
    studySessionsCompleted,
    allowCallsInStudy,
    allowWhatsAppInStudy,
    filter,
    selectedDate,
    tasks,
    completedCountTotal,
    lastDeleted,
    hydrated,
    hydrate,
    setAgeGroup,
    setWaterReminderEnabled,
    setStudyMinutes,
    startStudyLock,
    endStudyLock,
    setStudyExceptions,
    setFilter,
    setSelectedDate,
    addTask,
    toggleTask,
    deleteTask,
    undoDelete,
    dismissUndo,
    updateTask,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
    clearCompleted,
  } = useTodoStore();

  const [activeTab, setActiveTab] = useState<AppTab>('tasks');
  const [ageModalOpen, setAgeModalOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [celebrationKey, setCelebrationKey] = useState(0);
  const [celebrationMsg, setCelebrationMsg] = useState('');
  const [inAppPopup, setInAppPopup] = useState<{ title: string; body: string } | null>(null);

  useEffect(() => {
    hydrate();
    initNotifications();
  }, [hydrate]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationReceivedListener((notification) => {
      const { title, body } = notification.request.content;
      if (title || body) {
        setInAppPopup({ title: title ?? 'Reminder', body: body ?? '' });
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!inAppPopup) return;
    const timer = setTimeout(() => setInAppPopup(null), 4500);
    return () => clearTimeout(timer);
  }, [inAppPopup]);

  useEffect(() => {
    if (!hydrated) return;
    if (waterReminderEnabled) {
      scheduleHourlyWaterReminder();
      const hourlyTimer = setInterval(() => {
        setInAppPopup({
          title: 'Drink Water',
          body: 'Hourly reminder: take a moment to drink a glass of water.',
        });
        if (Platform.OS === 'web') {
          sendTestPopupNotification(
            'Drink Water',
            'Hourly reminder: take a moment to drink a glass of water.'
          );
        }
      }, 3600_000);
      return () => clearInterval(hourlyTimer);
    }
    cancelHourlyWaterReminder();
  }, [hydrated, waterReminderEnabled]);

  useEffect(() => {
    if (hydrated && !hasOnboarded) {
      setAgeModalOpen(true);
    }
  }, [hydrated, hasOnboarded]);

  useEffect(() => {
    if (!lastDeleted) return;
    const timer = setTimeout(() => {
      dismissUndo();
    }, 4000);
    return () => clearTimeout(timer);
  }, [lastDeleted, dismissUndo]);

  const profile = AGE_PROFILES[ageGroup];

  const doneCount = useMemo(() => tasks.filter((t) => t.done).length, [tasks]);

  const filteredTasks = useMemo(() => {
    if (filter === 'active') return tasks.filter((t) => !t.done);
    if (filter === 'done') return tasks.filter((t) => t.done);
    return tasks;
  }, [tasks, filter]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId]
  );

  const handleAdd = (title: string, priority: Priority) => {
    addTask({ title, priority });
  };

  const handleToggle = (id: string) => {
    const target = tasks.find((t) => t.id === id);
    const becameDone = toggleTask(id);
    if (becameDone) {
      if (target?.notificationId) {
        cancelTaskNotification(target.notificationId);
        updateTask(id, { notificationId: undefined });
      }
      const msgs = profile.completionMessages;
      const msg = msgs[Math.floor(Math.random() * msgs.length)];
      setCelebrationMsg(msg);
      setCelebrationKey((k) => k + 1);
    }
  };

  const handleDelete = (id: string) => {
    const target = tasks.find((t) => t.id === id);
    if (target?.notificationId) {
      cancelTaskNotification(target.notificationId);
    }
    deleteTask(id);
  };

  const handleUpdateTask = (id: string, patch: Parameters<typeof updateTask>[1]) => {
    updateTask(id, patch);
    const existing = tasks.find((t) => t.id === id);
    if (existing) {
      const merged = { ...existing, ...patch };
      scheduleTaskNotification(merged).then((notifId) => {
        if (notifId !== merged.notificationId) {
          updateTask(id, { notificationId: notifId ?? undefined });
        }
      });
    }
  };

  const handleToggleWaterReminder = () => {
    const next = !waterReminderEnabled;
    setWaterReminderEnabled(next);
    if (next) {
      setInAppPopup({
        title: 'Drink Water',
        body: 'Hourly reminder enabled — you will be reminded every hour.',
      });
      sendTestPopupNotification(
        'Drink Water',
        'Hourly reminder enabled — you will be reminded every hour.'
      );
    } else {
      setInAppPopup({
        title: 'Water Reminder Off',
        body: 'Hourly hydration reminders paused.',
      });
    }
  };

  const handleStartStudyLock = (minutes: number) => {
    const endMs = startStudyLock(minutes);
    scheduleStudyEndNotification(endMs, minutes);
  };

  const handleEndStudyLock = (completed: boolean) => {
    endStudyLock(completed);
    cancelStudyEndNotification();
    if (completed) {
      setInAppPopup({
        title: 'Study Session Complete',
        body: 'Great focus! Your study lock has finished.',
      });
      if (Platform.OS === 'web') {
        sendTestPopupNotification(
          'Study Session Complete',
          'Great focus! Your study lock has finished.'
        );
      }
    }
  };

  const topActiveTaskTitle = useMemo(
    () => tasks.find((t) => !t.done)?.title,
    [tasks]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.container}>
          <SummaryHeaderCard
            profile={profile}
            totalCount={tasks.length}
            doneCount={doneCount}
            completedCountTotal={completedCountTotal}
            waterReminderEnabled={waterReminderEnabled}
            onPressAgeSwitch={() => setAgeModalOpen(true)}
            onToggleWaterReminder={handleToggleWaterReminder}
          />

          <View style={styles.tabBar}>
            {TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setActiveTab(t.id)}
                  style={[styles.tabPill, active && styles.tabPillActive]}
                >
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {activeTab === 'tasks' && (
            <>
              <QuickAddBar profile={profile} onAdd={handleAdd} />

              <View style={styles.filterBar}>
                <View style={styles.filterPills}>
                  {FILTERS.map((f) => {
                    const active = filter === f.id;
                    return (
                      <Pressable
                        key={f.id}
                        onPress={() => setFilter(f.id)}
                        style={[styles.filterPill, active && styles.filterPillActive]}
                      >
                        <Text style={[styles.filterText, active && styles.filterTextActive]}>
                          {f.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {doneCount > 0 && (
                  <Pressable onPress={clearCompleted} hitSlop={8}>
                    <Text style={styles.clearText}>Clear done</Text>
                  </Pressable>
                )}
              </View>

              <FlatList
                data={filteredTasks}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <TaskRow
                    item={item}
                    profile={profile}
                    onToggle={handleToggle}
                    onDelete={handleDelete}
                    onPress={(t) => setSelectedTaskId(t.id)}
                  />
                )}
                ListEmptyComponent={
                  <View style={styles.emptyBox}>
                    <Text style={styles.emptyText}>{profile.emptyMessage}</Text>
                  </View>
                }
              />

              <Text style={styles.hintFooter}>
                Swipe right to complete · Swipe left to delete · Tap to edit
              </Text>
            </>
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              profile={profile}
              tasks={tasks}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              onAddTask={handleAdd}
              onToggleTask={handleToggle}
              onDeleteTask={handleDelete}
              onPressTask={(t) => setSelectedTaskId(t.id)}
            />
          )}

          {activeTab === 'review' && (
            <ReviewProgressView
              profile={profile}
              tasks={tasks}
              completedCountTotal={completedCountTotal}
              onClearCompleted={clearCompleted}
            />
          )}

          {activeTab === 'study' && (
            <StudyModeView
              profile={profile}
              studyMinutes={studyMinutes}
              studyLockUntil={studyLockUntil}
              studySessionsCompleted={studySessionsCompleted}
              allowCallsInStudy={allowCallsInStudy}
              allowWhatsAppInStudy={allowWhatsAppInStudy}
              activeTaskTitle={topActiveTaskTitle}
              onChangeMinutes={setStudyMinutes}
              onStartLock={handleStartStudyLock}
              onEndLock={handleEndStudyLock}
              onToggleCalls={() => setStudyExceptions({ allowCallsInStudy: !allowCallsInStudy })}
              onToggleWhatsApp={() =>
                setStudyExceptions({ allowWhatsAppInStudy: !allowWhatsAppInStudy })
              }
            />
          )}
        </View>
      </KeyboardAvoidingView>

      {lastDeleted && (
        <View style={styles.undoBar}>
          <Text numberOfLines={1} style={styles.undoText}>
            Deleted “{lastDeleted.item.title}”
          </Text>
          <View style={styles.undoActions}>
            <MinimalButton
              label="Undo"
              size="sm"
              variant="secondary"
              motion={profile.motion}
              onPress={undoDelete}
            />
            <Pressable
              onPress={dismissUndo}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Dismiss undo"
              style={styles.undoDismissBtn}
            >
              <Text style={styles.undoDismissText}>×</Text>
            </Pressable>
          </View>
        </View>
      )}

      <CelebrationOverlay
        triggerKey={celebrationKey}
        message={celebrationMsg}
        profile={profile}
      />

      <AgeOnboardingModal
        visible={ageModalOpen}
        currentAgeGroup={ageGroup}
        onSelect={(group) => {
          setAgeGroup(group, true);
          setAgeModalOpen(false);
        }}
        onClose={hasOnboarded ? () => setAgeModalOpen(false) : undefined}
      />

      <TaskDetailModal
        item={selectedTask}
        profile={profile}
        onClose={() => setSelectedTaskId(null)}
        onUpdate={handleUpdateTask}
        onDelete={handleDelete}
        onAddSubtask={addSubtask}
        onToggleSubtask={toggleSubtask}
        onDeleteSubtask={deleteSubtask}
      />

      {inAppPopup && (
        <Pressable
          onPress={() => setInAppPopup(null)}
          style={styles.popupBanner}
        >
          <Text style={styles.popupEyebrow}>NOTIFICATION</Text>
          <Text style={styles.popupTitle}>{inAppPopup.title}</Text>
          {Boolean(inAppPopup.body) && (
            <Text style={styles.popupBody}>{inAppPopup.body}</Text>
          )}
        </Pressable>
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <MainScreen />
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.xs,
    gap: SPACING.sm,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    padding: 3,
    gap: 4,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPillActive: {
    backgroundColor: COLORS.ink,
  },
  tabText: {
    fontFamily: FONTS.mono,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  tabTextActive: {
    color: COLORS.white,
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  filterPills: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    borderWidth: 1.5,
    borderColor: COLORS.borderSubtle,
    backgroundColor: COLORS.surface,
  },
  filterPillActive: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  filterText: {
    fontFamily: FONTS.mono,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  filterTextActive: {
    color: COLORS.white,
  },
  clearText: {
    fontFamily: FONTS.mono,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkMuted,
  },
  listContent: {
    paddingBottom: 96,
    paddingTop: 2,
  },
  emptyBox: {
    paddingVertical: 40,
    alignItems: 'center',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.borderSubtle,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.inkMuted,
    textAlign: 'center',
  },
  hintFooter: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    color: COLORS.inkMuted,
    textAlign: 'center',
    paddingBottom: SPACING.sm,
  },
  undoBar: {
    position: 'absolute',
    bottom: 24,
    left: SPACING.lg,
    right: SPACING.lg,
    maxWidth: 560,
    alignSelf: 'center',
    backgroundColor: COLORS.ink,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  undoText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  undoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  undoDismissBtn: {
    paddingHorizontal: 4,
    paddingVertical: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  undoDismissText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 20,
  },
  popupBanner: {
    position: 'absolute',
    top: 56,
    left: SPACING.lg,
    right: SPACING.lg,
    maxWidth: 560,
    alignSelf: 'center',
    backgroundColor: COLORS.ink,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: 2,
    zIndex: 60,
  },
  popupEyebrow: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    fontWeight: '700',
    color: '#A1A1AA',
    letterSpacing: 0.7,
  },
  popupTitle: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
  popupBody: {
    color: '#E4E4E7',
    fontSize: 12,
  },
});
