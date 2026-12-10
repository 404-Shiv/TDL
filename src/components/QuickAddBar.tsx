import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AgeProfile } from '../config/ageProfiles';
import { COLORS, FONTS, RADII, SPACING } from '../theme/tokens';
import { Priority } from '../types/todo';
import { MinimalButton } from './ui/MinimalButton';
import { MinimalCard } from './ui/MinimalCard';

interface QuickAddBarProps {
  profile: AgeProfile;
  onAdd: (title: string, priority: Priority) => void;
}

const PRIORITY_CYCLE: Priority[] = ['low', 'med', 'high'];

export const QuickAddBar: React.FC<QuickAddBarProps> = ({ profile, onAdd }) => {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('med');

  const handleSubmit = () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    onAdd(trimmed, priority);
    setTitle('');
  };

  const cyclePriority = () => {
    const idx = PRIORITY_CYCLE.indexOf(priority);
    setPriority(PRIORITY_CYCLE[(idx + 1) % PRIORITY_CYCLE.length]);
  };

  const priorityLabel = priority.toUpperCase();

  return (
    <MinimalCard borderWidth={profile.borderWidth} shadowOffset={2} contentStyle={styles.card}>
      <View style={styles.row}>
        <TextInput
          value={title}
          onChangeText={setTitle}
          onSubmitEditing={handleSubmit}
          placeholder="Add a task..."
          placeholderTextColor={COLORS.inkMuted}
          returnKeyType="done"
          style={[
            styles.input,
            {
              fontSize: Math.round(15 * profile.typographyScale),
              minHeight: Math.max(40, profile.minTouchHeight - 10),
            },
          ]}
        />

        <Pressable
          onPress={cyclePriority}
          accessibilityRole="button"
          accessibilityLabel={`Priority ${priorityLabel}, tap to change`}
          style={[
            styles.priorityChip,
            priority === 'high' && styles.priorityHigh,
          ]}
        >
          <Text
            style={[
              styles.priorityText,
              priority === 'high' && styles.priorityTextHigh,
            ]}
          >
            {priorityLabel}
          </Text>
        </Pressable>

        <MinimalButton
          label="+ Add"
          size="md"
          motion={profile.motion}
          onPress={handleSubmit}
          disabled={!title.trim()}
        />
      </View>
    </MinimalCard>
  );
};

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  input: {
    flex: 1,
    color: COLORS.ink,
    paddingVertical: 6,
    paddingHorizontal: 4,
    fontWeight: '500',
  },
  priorityChip: {
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADII.sm,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  priorityHigh: {
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
  },
  priorityText: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  priorityTextHigh: {
    color: COLORS.white,
  },
});
