import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  FadeInDown,
  FadeOutUp,
  Layout,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { AgeProfile } from '../config/ageProfiles';
import { COLORS, FONTS, RADII, SPACING } from '../theme/tokens';
import { TodoItem } from '../types/todo';
import { MinimalBadge } from './ui/MinimalBadge';

interface TaskRowProps {
  item: TodoItem;
  profile: AgeProfile;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onPress: (item: TodoItem) => void;
}

const SWIPE_THRESHOLD = 72;

export const TaskRow: React.FC<TaskRowProps> = ({
  item,
  profile,
  onToggle,
  onDelete,
  onPress,
}) => {
  const translateX = useSharedValue(0);

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
  };

  const panGesture = Gesture.Pan()
    .activeOffsetX([-14, 14])
    .failOffsetY([-10, 10])
    .onUpdate((e) => {
      translateX.value = Math.max(-120, Math.min(120, e.translationX));
    })
    .onEnd(() => {
      if (translateX.value > SWIPE_THRESHOLD) {
        runOnJS(triggerHaptic)();
        runOnJS(onToggle)(item.id);
      } else if (translateX.value < -SWIPE_THRESHOLD) {
        runOnJS(triggerHaptic)();
        runOnJS(onDelete)(item.id);
      }

      if (profile.motion.useTiming) {
        translateX.value = withTiming(0, {
          duration: profile.motion.timingMs ?? 200,
          easing: Easing.out(Easing.cubic),
        });
      } else {
        translateX.value = withSpring(0, {
          damping: profile.motion.damping,
          stiffness: profile.motion.stiffness,
          mass: profile.motion.mass,
        });
      }
    });

  const rowAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const rightActionStyle = useAnimatedStyle(() => ({
    opacity: translateX.value > 12 ? Math.min(1, translateX.value / SWIPE_THRESHOLD) : 0,
  }));

  const leftActionStyle = useAnimatedStyle(() => ({
    opacity: translateX.value < -12 ? Math.min(1, -translateX.value / SWIPE_THRESHOLD) : 0,
  }));

  const subtasksDone = item.subtasks.filter((s) => s.done).length;

  return (
    <Animated.View
      entering={
        profile.motion.useTiming
          ? FadeInDown.duration(180)
          : FadeInDown.springify().damping(profile.motion.damping).stiffness(profile.motion.stiffness)
      }
      exiting={FadeOutUp.duration(140)}
      layout={Layout.springify().damping(20).stiffness(240)}
      style={styles.outer}
    >
      <View style={styles.swipeUnderlay}>
        <Animated.Text style={[styles.swipeHintLeft, rightActionStyle]}>
          {item.done ? 'UNDO' : 'DONE'}
        </Animated.Text>
        <Animated.Text style={[styles.swipeHintRight, leftActionStyle]}>DELETE</Animated.Text>
      </View>

      <GestureDetector gesture={panGesture}>
        <Animated.View style={[styles.shadowWrap, rowAnimatedStyle]}>
          <View pointerEvents="none" style={styles.shadowLayer} />
          <Pressable
            onPress={() => onPress(item)}
            style={[
              styles.card,
              {
                minHeight: profile.minTouchHeight,
                borderWidth: profile.borderWidth,
                backgroundColor: item.done ? COLORS.surfaceMuted : COLORS.surface,
              },
            ]}
          >
            <Pressable
              onPress={() => {
                triggerHaptic();
                onToggle(item.id);
              }}
              hitSlop={10}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: item.done }}
              accessibilityLabel={`Mark ${item.title} as ${item.done ? 'incomplete' : 'complete'}`}
              style={[
                styles.checkbox,
                {
                  width: profile.id === 'kids' || profile.id === 'seniors' ? 26 : 22,
                  height: profile.id === 'kids' || profile.id === 'seniors' ? 26 : 22,
                  backgroundColor: item.done ? COLORS.ink : COLORS.surface,
                },
              ]}
            >
              {item.done && <Text style={styles.checkmark}>✓</Text>}
            </Pressable>

            <View style={styles.body}>
              <Text
                numberOfLines={2}
                style={[
                  styles.title,
                  {
                    fontSize: Math.round(15 * profile.typographyScale),
                    textDecorationLine: item.done ? 'line-through' : 'none',
                    color: item.done ? COLORS.inkMuted : COLORS.ink,
                  },
                ]}
              >
                {item.title}
              </Text>

              <View style={styles.metaRow}>
                <MinimalBadge
                  label={item.tag.toUpperCase()}
                  tone="neutral"
                />
                {item.priority === 'high' && !item.done && (
                  <MinimalBadge label="HIGH" tone="dark" />
                )}
                {item.dueTime && (
                  <Text style={styles.metaText}>{item.dueTime}</Text>
                )}
                {item.subtasks.length > 0 && (
                  <Text style={styles.metaText}>
                    {subtasksDone}/{item.subtasks.length} steps
                  </Text>
                )}
              </View>
            </View>
          </Pressable>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  outer: {
    position: 'relative',
    marginBottom: SPACING.sm,
  },
  swipeUnderlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    marginRight: 2,
    marginBottom: 2,
  },
  swipeHintLeft: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.success,
  },
  swipeHintRight: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.danger,
  },
  shadowWrap: {
    position: 'relative',
    paddingRight: 2,
    paddingBottom: 2,
  },
  shadowLayer: {
    position: 'absolute',
    top: 2,
    left: 2,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.ink,
    borderRadius: RADII.md,
  },
  card: {
    borderColor: COLORS.ink,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  checkbox: {
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 16,
  },
  body: {
    flex: 1,
    gap: 6,
  },
  title: {
    fontWeight: '600',
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  metaText: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
});
