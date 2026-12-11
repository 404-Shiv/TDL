import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AgeProfile } from '../config/ageProfiles';
import { COLORS, FONTS, RADII, SPACING } from '../theme/tokens';
import { MinimalBadge } from './ui/MinimalBadge';
import { MinimalButton } from './ui/MinimalButton';
import { MinimalCard } from './ui/MinimalCard';

interface StudyModeViewProps {
  profile: AgeProfile;
  studyMinutes: number;
  studyLockUntil: number | null;
  studySessionsCompleted: number;
  allowCallsInStudy: boolean;
  allowWhatsAppInStudy: boolean;
  activeTaskTitle?: string;
  onChangeMinutes: (minutes: number) => void;
  onStartLock: (minutes: number) => void;
  onEndLock: (completed: boolean) => void;
  onToggleCalls: () => void;
  onToggleWhatsApp: () => void;
}

const PRESETS = [
  { label: '1m', minutes: 1 },
  { label: '15m', minutes: 15 },
  { label: '1h', minutes: 60 },
  { label: '4h', minutes: 240 },
  { label: '12h', minutes: 720 },
  { label: '24h', minutes: 1440 },
];

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h 00m`;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

function formatCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.ceil(msRemaining / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const StudyModeView: React.FC<StudyModeViewProps> = ({
  profile,
  studyMinutes,
  studyLockUntil,
  studySessionsCompleted,
  allowCallsInStudy,
  allowWhatsAppInStudy,
  activeTaskTitle,
  onChangeMinutes,
  onStartLock,
  onEndLock,
  onToggleCalls,
  onToggleWhatsApp,
}) => {
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    studyLockUntil ? Math.max(0, studyLockUntil - Date.now()) : 0
  );
  const [confirmUnlock, setConfirmUnlock] = useState(false);
  const isLocked = studyLockUntil !== null;
  const displayMs = remainingMs > 0 ? remainingMs : studyMinutes * 60_000;

  useEffect(() => {
    if (!studyLockUntil) return;

    const tick = () => {
      const left = studyLockUntil - Date.now();
      if (left <= 0) {
        setRemainingMs(0);
        setConfirmUnlock(false);
        onEndLock(true);
      } else {
        setRemainingMs(left);
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [studyLockUntil, onEndLock]);

  // Block Android hardware back button while Study Lock is active
  useEffect(() => {
    if (!isLocked || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [isLocked]);

  return (
    <>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <MinimalCard borderWidth={profile.borderWidth} shadowOffset={3} contentStyle={styles.card}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.eyebrow}>SCREENTIME FOCUS LOCK</Text>
              <Text style={[styles.heading, { fontSize: Math.round(22 * profile.typographyScale) }]}>
                Study Mode
              </Text>
            </View>
            <MinimalBadge label={`SESSIONS: ${studySessionsCompleted}`} tone="dark" />
          </View>

            <View style={styles.durationBox}>
              <Text style={styles.durationLabel}>LOCK DURATION (1m – 24h)</Text>
              <Text style={styles.durationValue}>{formatDuration(studyMinutes)}</Text>

              <View style={styles.adjustRow}>
                <MinimalButton
                  label="-1h"
                  size="sm"
                  variant="secondary"
                  motion={profile.motion}
                  disabled={studyMinutes <= 1}
                  onPress={() => onChangeMinutes(studyMinutes - 60)}
                />
                <MinimalButton
                  label="-1m"
                  size="sm"
                  variant="secondary"
                  motion={profile.motion}
                  disabled={studyMinutes <= 1}
                  onPress={() => onChangeMinutes(studyMinutes - 1)}
                />
                <MinimalButton
                  label="+1m"
                  size="sm"
                  variant="secondary"
                  motion={profile.motion}
                  disabled={studyMinutes >= 1440}
                  onPress={() => onChangeMinutes(studyMinutes + 1)}
                />
                <MinimalButton
                  label="+1h"
                  size="sm"
                  variant="secondary"
                  motion={profile.motion}
                  disabled={studyMinutes >= 1440}
                  onPress={() => onChangeMinutes(studyMinutes + 60)}
                />
              </View>
            </View>

          <View style={styles.presetRow}>
            {PRESETS.map((p) => {
              const active = studyMinutes === p.minutes;
              return (
                <Pressable
                  key={p.label}
                  onPress={() => onChangeMinutes(p.minutes)}
                  style={[styles.presetPill, active && styles.presetPillActive]}
                >
                  <Text style={[styles.presetText, active && styles.presetTextActive]}>
                    {p.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <MinimalButton
            label={`Lock Screen for ${formatDuration(studyMinutes)}`}
            size="lg"
            motion={profile.motion}
            onPress={() => {
              setConfirmUnlock(false);
              onStartLock(studyMinutes);
            }}
            style={styles.fullBtn}
          />
        </MinimalCard>

        <MinimalCard borderWidth={profile.borderWidth} shadowOffset={2} contentStyle={styles.tipCard}>
          <Text style={styles.eyebrow}>ALLOW ONLY IMPORTANT POP-UPS</Text>
          <Text style={styles.tipText}>
            Choose which alerts you want allowed during Study Mode, then set them as exceptions in
            your phone’s <Text style={styles.tipBold}>Do Not Disturb (DND)</Text> settings so all
            other apps stay silent.
          </Text>

          <View style={styles.exceptionRow}>
            <Pressable
              onPress={onToggleCalls}
              style={[styles.exceptionPill, allowCallsInStudy && styles.exceptionPillActive]}
            >
              <Text
                style={[styles.exceptionText, allowCallsInStudy && styles.exceptionTextActive]}
              >
                Phone Calls: {allowCallsInStudy ? 'ON' : 'OFF'}
              </Text>
            </Pressable>

            <Pressable
              onPress={onToggleWhatsApp}
              style={[styles.exceptionPill, allowWhatsAppInStudy && styles.exceptionPillActive]}
            >
              <Text
                style={[styles.exceptionText, allowWhatsAppInStudy && styles.exceptionTextActive]}
              >
                WhatsApp: {allowWhatsAppInStudy ? 'ON' : 'OFF'}
              </Text>
            </Pressable>
          </View>

          {Platform.OS !== 'web' && (
            <MinimalButton
              label="Open Phone Settings (DND)"
              size="sm"
              variant="secondary"
              motion={profile.motion}
              onPress={() => {
                Linking.openSettings().catch(() => {});
              }}
            />
          )}
        </MinimalCard>
      </ScrollView>

      <Modal
        visible={isLocked}
        animationType="fade"
        presentationStyle="fullScreen"
        statusBarTranslucent
        onRequestClose={() => {
          // Intentionally ignore hardware back / modal close while locked
        }}
      >
        <StatusBar hidden={isLocked} />
        <View style={styles.lockScreen}>
          <Text style={styles.lockEyebrow}>STUDY LOCK ACTIVE</Text>
          <Text style={styles.lockTimer}>{formatCountdown(displayMs)}</Text>

          {studyMinutes < 30 ? (
            <Text style={styles.sprintLockNote}>
              SPRINT LOCK (&lt; 30m) · NO EARLY EXIT
            </Text>
          ) : !confirmUnlock ? (
            <Pressable
              onPress={() => setConfirmUnlock(true)}
              style={styles.unlockTrigger}
            >
              <Text style={styles.unlockTriggerText}>End Session Early</Text>
            </Pressable>
          ) : (
            <View style={styles.confirmBox}>
              <Text style={styles.confirmPrompt}>Are you sure you want to unlock early?</Text>
              <View style={styles.confirmActions}>
                <Pressable
                  onPress={() => setConfirmUnlock(false)}
                  style={styles.stayBtn}
                >
                  <Text style={styles.stayBtnText}>Stay Focused</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setConfirmUnlock(false);
                    onEndLock(false);
                  }}
                  style={styles.exitBtn}
                >
                  <Text style={styles.exitBtnText}>Unlock Now</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </>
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
    alignItems: 'flex-start',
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
  subtitle: {
    fontSize: 13,
    color: COLORS.inkSecondary,
    lineHeight: 19,
  },
  durationBox: {
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    padding: SPACING.lg,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  durationLabel: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.inkMuted,
    letterSpacing: 0.8,
  },
  durationValue: {
    fontFamily: FONTS.mono,
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.ink,
  },
  adjustRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: 4,
  },
  presetRow: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  presetPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADII.sm,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  presetPillActive: {
    backgroundColor: COLORS.ink,
  },
  presetText: {
    fontFamily: FONTS.mono,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink,
  },
  presetTextActive: {
    color: COLORS.white,
  },
  fullBtn: {
    alignSelf: 'stretch',
  },
  tipCard: {
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  tipText: {
    fontSize: 13,
    color: COLORS.inkSecondary,
    lineHeight: 19,
  },
  tipBold: {
    fontWeight: '700',
    color: COLORS.ink,
  },
  exceptionRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    flexWrap: 'wrap',
  },
  exceptionPill: {
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: RADII.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: COLORS.surface,
  },
  exceptionPillActive: {
    backgroundColor: COLORS.ink,
  },
  exceptionText: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.ink,
  },
  exceptionTextActive: {
    color: COLORS.white,
  },
  allowedBanner: {
    borderWidth: 1,
    borderColor: '#3F3F46',
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: '#18181B',
  },
  allowedBannerText: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    fontWeight: '700',
    color: '#D4D4D8',
    letterSpacing: 0.6,
  },
  lockScreen: {
    flex: 1,
    backgroundColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxl,
    gap: SPACING.lg,
  },
  lockEyebrow: {
    fontFamily: FONTS.mono,
    fontSize: 12,
    fontWeight: '700',
    color: '#A1A1AA',
    letterSpacing: 1.4,
  },
  lockTimer: {
    fontFamily: FONTS.mono,
    fontSize: 52,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: 1,
  },
  lockSub: {
    fontSize: 14,
    color: '#D4D4D8',
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 300,
  },
  focusTaskBox: {
    width: '100%',
    maxWidth: 320,
    borderWidth: 1.5,
    borderColor: '#3F3F46',
    backgroundColor: '#18181B',
    borderRadius: RADII.md,
    padding: SPACING.md,
    gap: 4,
  },
  focusTaskLabel: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    fontWeight: '700',
    color: '#A1A1AA',
  },
  focusTaskTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
  },
  unlockTrigger: {
    marginTop: SPACING.xl,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderColor: '#3F3F46',
  },
  unlockTriggerText: {
    fontFamily: FONTS.mono,
    fontSize: 12,
    fontWeight: '600',
    color: '#A1A1AA',
  },
  sprintLockNote: {
    marginTop: SPACING.xl,
    fontFamily: FONTS.mono,
    fontSize: 11,
    fontWeight: '700',
    color: '#71717A',
    letterSpacing: 0.8,
  },
  confirmBox: {
    marginTop: SPACING.lg,
    width: '100%',
    maxWidth: 320,
    borderWidth: 1.5,
    borderColor: '#3F3F46',
    backgroundColor: '#18181B',
    borderRadius: RADII.md,
    padding: SPACING.lg,
    gap: SPACING.md,
    alignItems: 'center',
  },
  confirmPrompt: {
    fontSize: 13,
    color: COLORS.white,
    textAlign: 'center',
  },
  confirmActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  stayBtn: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.sm,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  stayBtnText: {
    color: COLORS.ink,
    fontWeight: '700',
    fontSize: 13,
  },
  exitBtn: {
    borderWidth: 1,
    borderColor: '#52525B',
    borderRadius: RADII.sm,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  exitBtnText: {
    color: '#FCA5A5',
    fontWeight: '600',
    fontSize: 13,
  },
});
