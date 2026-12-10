import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { AGE_GROUP_ORDER, AGE_PROFILES } from '../config/ageProfiles';
import { COLORS, FONTS, RADII, SPACING } from '../theme/tokens';
import { AgeGroup } from '../types/todo';
import { MinimalBadge } from './ui/MinimalBadge';
import { MinimalButton } from './ui/MinimalButton';
import { MinimalCard } from './ui/MinimalCard';

interface AgeOnboardingModalProps {
  visible: boolean;
  currentAgeGroup: AgeGroup;
  onSelect: (ageGroup: AgeGroup) => void;
  onClose?: () => void;
}

export const AgeOnboardingModal: React.FC<AgeOnboardingModalProps> = ({
  visible,
  currentAgeGroup,
  onSelect,
  onClose,
}) => {
  const activeProfile = AGE_PROFILES[currentAgeGroup];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Animated.View entering={FadeIn.duration(180)} style={styles.container}>
          <MinimalCard shadowOffset={4} borderWidth={2} radius={RADII.lg} contentStyle={styles.cardContent}>
            <View style={styles.headerRow}>
              <View style={styles.headerText}>
                <Text style={styles.eyebrow}>PERSONALIZE MOTION & UI</Text>
                <Text style={styles.title}>Select your pace</Text>
              </View>
              {onClose && (
                <MinimalButton
                  label="Done"
                  size="sm"
                  variant="secondary"
                  motion={activeProfile.motion}
                  onPress={onClose}
                />
              )}
            </View>

            <Text style={styles.subtitle}>
              Animations, tap targets, and feedback adapt automatically to your age group.
            </Text>

            <View style={styles.grid}>
              {AGE_GROUP_ORDER.map((key) => {
                const profile = AGE_PROFILES[key];
                const selected = key === currentAgeGroup;
                return (
                  <Pressable
                    key={key}
                    onPress={() => onSelect(key)}
                    accessibilityRole="button"
                    accessibilityLabel={`${profile.label} (${profile.ageRange})`}
                    style={[
                      styles.option,
                      {
                        backgroundColor: selected ? COLORS.ink : COLORS.surfaceMuted,
                        borderColor: COLORS.ink,
                      },
                    ]}
                  >
                    <View style={styles.optionTop}>
                      <Text style={[styles.optionLabel, { color: selected ? COLORS.white : COLORS.ink }]}>
                        {profile.label}
                      </Text>
                      <MinimalBadge
                        label={profile.ageRange}
                        tone={selected ? 'neutral' : 'dark'}
                        style={
                          selected
                            ? { backgroundColor: '#27272A', borderColor: '#3F3F46' }
                            : undefined
                        }
                        textStyle={selected ? { color: COLORS.white } : undefined}
                      />
                    </View>
                    <Text
                      style={[
                        styles.optionTagline,
                        { color: selected ? '#D4D4D8' : COLORS.inkSecondary },
                      ]}
                    >
                      {profile.tagline}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </MinimalCard>
        </Animated.View>
      </View>
    </Modal>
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
    maxWidth: 440,
  },
  cardContent: {
    padding: SPACING.xl,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  headerText: {
    flex: 1,
  },
  eyebrow: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkMuted,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.ink,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.inkSecondary,
    lineHeight: 18,
    marginTop: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  grid: {
    gap: SPACING.sm,
  },
  option: {
    borderWidth: 1.5,
    borderRadius: RADII.md,
    padding: SPACING.md,
  },
  optionTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  optionTagline: {
    fontSize: 13,
  },
});
