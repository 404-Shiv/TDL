import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AgeProfile } from '../config/ageProfiles';
import { COLORS, FONTS, RADII, SPACING } from '../theme/tokens';
import { sendTestPopupNotification } from '../services/notifications';
import { isValidDateKey } from '../utils/date';
import { Priority, TodoItem } from '../types/todo';
import { MinimalButton } from './ui/MinimalButton';
import { MinimalCard } from './ui/MinimalCard';

interface TaskDetailModalProps {
  item: TodoItem | null;
  profile: AgeProfile;
  onClose: () => void;
  onUpdate: (id: string, patch: Partial<Omit<TodoItem, 'id' | 'createdAt'>>) => void;
  onDelete: (id: string) => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onDeleteSubtask: (taskId: string, subtaskId: string) => void;
}

const PRIORITIES: Priority[] = ['low', 'med', 'high'];

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({
  item,
  profile,
  onClose,
  onUpdate,
  onDelete,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
}) => {
  if (!item) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <TaskDetailForm
        key={item.id}
        item={item}
        profile={profile}
        onClose={onClose}
        onUpdate={onUpdate}
        onDelete={onDelete}
        onAddSubtask={onAddSubtask}
        onToggleSubtask={onToggleSubtask}
        onDeleteSubtask={onDeleteSubtask}
      />
    </Modal>
  );
};

const TaskDetailForm: React.FC<Omit<TaskDetailModalProps, 'item'> & { item: TodoItem }> = ({
  item,
  profile,
  onClose,
  onUpdate,
  onDelete,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
}) => {
  const [title, setTitle] = useState(item.title);
  const [priority, setPriority] = useState<Priority>(item.priority);
  const [notes, setNotes] = useState(item.notes ?? '');
  const [tag, setTag] = useState(item.tag);
  const [dueDate, setDueDate] = useState(item.dueDate ?? '');
  const [dueTime, setDueTime] = useState(item.dueTime ?? '');
  const [subtaskText, setSubtaskText] = useState('');

  const handleSave = () => {
    const trimmedDate = dueDate.trim();
    onUpdate(item.id, {
      title: title.trim() || item.title,
      priority,
      notes: notes.trim() || undefined,
      tag: tag.trim().toLowerCase() || 'general',
      dueDate: isValidDateKey(trimmedDate) ? trimmedDate : item.dueDate,
      dueTime: dueTime.trim() || undefined,
    });
    onClose();
  };

  const handleAddSub = () => {
    if (!subtaskText.trim()) return;
    onAddSubtask(item.id, subtaskText.trim());
    setSubtaskText('');
  };

  return (
      <View style={styles.backdrop}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.container}
        >
          <MinimalCard shadowOffset={4} borderWidth={2} radius={RADII.lg} contentStyle={styles.card}>
            <View style={styles.header}>
              <Text style={styles.eyebrow}>TASK DETAILS</Text>
              <MinimalButton
                label="Close"
                size="sm"
                variant="secondary"
                motion={profile.motion}
                onPress={onClose}
              />
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
              <Text style={styles.fieldLabel}>TITLE</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                style={[styles.input, { fontSize: Math.round(16 * profile.typographyScale) }]}
                placeholder="Task title"
                placeholderTextColor={COLORS.inkMuted}
              />

              <Text style={styles.fieldLabel}>PRIORITY</Text>
              <View style={styles.priorityRow}>
                {PRIORITIES.map((p) => {
                  const active = priority === p;
                  return (
                    <Pressable
                      key={p}
                      onPress={() => setPriority(p)}
                      style={[styles.priorityPill, active && styles.priorityPillActive]}
                    >
                      <Text style={[styles.priorityText, active && styles.priorityTextActive]}>
                        {p.toUpperCase()}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.twoCol}>
                <View style={styles.col}>
                  <Text style={styles.fieldLabel}>DATE (YYYY-MM-DD)</Text>
                  <TextInput
                    value={dueDate}
                    onChangeText={setDueDate}
                    style={styles.input}
                    placeholder="2026-12-10"
                    placeholderTextColor={COLORS.inkMuted}
                  />
                </View>
                <View style={styles.col}>
                  <Text style={styles.fieldLabel}>TIME</Text>
                  <TextInput
                    value={dueTime}
                    onChangeText={setDueTime}
                    style={styles.input}
                    placeholder="14:30"
                    placeholderTextColor={COLORS.inkMuted}
                  />
                </View>
              </View>

              <Text style={styles.fieldLabel}>TAG</Text>
              <TextInput
                value={tag}
                onChangeText={setTag}
                style={styles.input}
                placeholder="focus"
                placeholderTextColor={COLORS.inkMuted}
              />

              <Text style={styles.fieldLabel}>NOTES</Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                multiline
                style={[styles.input, styles.notesInput]}
                placeholder="Add optional notes..."
                placeholderTextColor={COLORS.inkMuted}
              />

              <Text style={styles.fieldLabel}>STEPS ({item.subtasks.length})</Text>
              <View style={styles.subtaskAddRow}>
                <TextInput
                  value={subtaskText}
                  onChangeText={setSubtaskText}
                  onSubmitEditing={handleAddSub}
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Add a step..."
                  placeholderTextColor={COLORS.inkMuted}
                />
                <MinimalButton
                  label="Add"
                  size="sm"
                  motion={profile.motion}
                  onPress={handleAddSub}
                  disabled={!subtaskText.trim()}
                />
              </View>

              {item.subtasks.map((sub) => (
                <View key={sub.id} style={styles.subtaskRow}>
                  <Pressable
                    onPress={() => onToggleSubtask(item.id, sub.id)}
                    style={styles.subtaskToggle}
                  >
                    <View style={[styles.subCheck, sub.done && styles.subCheckDone]}>
                      {sub.done && <Text style={styles.subCheckMark}>✓</Text>}
                    </View>
                    <Text style={[styles.subTitle, sub.done && styles.subTitleDone]}>
                      {sub.title}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => onDeleteSubtask(item.id, sub.id)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Delete step ${sub.title}`}
                    style={styles.subDeleteBtn}
                  >
                    <Text style={styles.subDeleteText}>×</Text>
                  </Pressable>
                </View>
              ))}
            </ScrollView>

            <View style={styles.footer}>
              <MinimalButton
                label="Delete"
                size="sm"
                variant="secondary"
                motion={profile.motion}
                onPress={() => {
                  onDelete(item.id);
                  onClose();
                }}
                textStyle={{ color: COLORS.danger }}
              />
              <MinimalButton
                label="Test Pop-up"
                size="sm"
                variant="secondary"
                motion={profile.motion}
                onPress={() => {
                  sendTestPopupNotification(
                    `Reminder: ${title.trim() || item.title}`,
                    dueTime.trim() ? `Scheduled for ${dueTime.trim()}` : 'Task reminder pop-up'
                  );
                }}
              />
              <MinimalButton
                label="Save"
                size="md"
                motion={profile.motion}
                onPress={handleSave}
              />
            </View>
          </MinimalCard>
        </KeyboardAvoidingView>
      </View>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 17, 17, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  container: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '86%',
  },
  card: {
    padding: SPACING.xl,
    maxHeight: '100%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  eyebrow: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkMuted,
    letterSpacing: 0.8,
  },
  scroll: {
    gap: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  fieldLabel: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.inkMuted,
    letterSpacing: 0.6,
    marginTop: 6,
  },
  input: {
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: SPACING.md,
    paddingVertical: 9,
    color: COLORS.ink,
    fontSize: 14,
  },
  notesInput: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  priorityRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  priorityPill: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: RADII.sm,
    paddingVertical: 8,
    alignItems: 'center',
    backgroundColor: COLORS.surface,
  },
  priorityPillActive: {
    backgroundColor: COLORS.ink,
  },
  priorityText: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.ink,
  },
  priorityTextActive: {
    color: COLORS.white,
  },
  twoCol: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  col: {
    flex: 1,
  },
  subtaskAddRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  subtaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    paddingVertical: 6,
  },
  subtaskToggle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  subDeleteBtn: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subDeleteText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.inkMuted,
    lineHeight: 20,
  },
  subCheck: {
    width: 18,
    height: 18,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subCheckDone: {
    backgroundColor: COLORS.ink,
  },
  subCheckMark: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },
  subTitle: {
    fontSize: 14,
    color: COLORS.ink,
  },
  subTitleDone: {
    textDecorationLine: 'line-through',
    color: COLORS.inkMuted,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
});
