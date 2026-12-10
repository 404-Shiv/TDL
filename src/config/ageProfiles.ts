import { AgeGroup } from '../types/todo';

export type CelebrationType = 'stars' | 'streak' | 'strikethrough' | 'calm';

export interface MotionConfig {
  damping: number;
  stiffness: number;
  mass: number;
  useTiming?: boolean;
  timingMs?: number;
  pressScale: number;
}

export interface AgeProfile {
  id: AgeGroup;
  label: string;
  ageRange: string;
  tagline: string;
  rewardLabel: string;
  celebrationType: CelebrationType;
  typographyScale: number;
  minTouchHeight: number;
  borderWidth: number;
  motion: MotionConfig;
  completionMessages: string[];
  emptyMessage: string;
}

export const KIDS_BOUNCY_MOTION: MotionConfig = {
  damping: 10,
  stiffness: 185,
  mass: 0.9,
  pressScale: 0.96,
};

export const AGE_PROFILES: Record<AgeGroup, AgeProfile> = {
  kids: {
    id: 'kids',
    label: 'Kids',
    ageRange: '5–12',
    tagline: 'Bouncy & playful',
    rewardLabel: 'STARS',
    celebrationType: 'stars',
    typographyScale: 1.08,
    minTouchHeight: 58,
    borderWidth: 2,
    motion: KIDS_BOUNCY_MOTION,
    completionMessages: [
      'Nice job! +1 Star',
      'Awesome work!',
      'Star earned!',
      'Keep going!',
    ],
    emptyMessage: 'All done! Time to play or add a new quest.',
  },
  teens: {
    id: 'teens',
    label: 'Teens',
    ageRange: '13–24',
    tagline: 'Snappy & kinetic',
    rewardLabel: 'STREAK',
    celebrationType: 'stars',
    typographyScale: 1.0,
    minTouchHeight: 48,
    borderWidth: 1.5,
    motion: KIDS_BOUNCY_MOTION,
    completionMessages: [
      'Locked in.',
      'Momentum +1',
      'Clean finish.',
      'Streak alive.',
    ],
    emptyMessage: 'Inbox zero. Add your next move above.',
  },
  adults: {
    id: 'adults',
    label: 'Adults',
    ageRange: '25–54',
    tagline: 'Crisp & focused',
    rewardLabel: 'DONE',
    celebrationType: 'stars',
    typographyScale: 1.0,
    minTouchHeight: 48,
    borderWidth: 1.5,
    motion: KIDS_BOUNCY_MOTION,
    completionMessages: [
      'Task completed.',
      'Checked off.',
      'One less thing.',
    ],
    emptyMessage: 'No tasks in this view.',
  },
  seniors: {
    id: 'seniors',
    label: 'Calm',
    ageRange: '55+',
    tagline: 'Gentle & clear',
    rewardLabel: 'COMPLETED',
    celebrationType: 'stars',
    typographyScale: 1.18,
    minTouchHeight: 60,
    borderWidth: 2,
    motion: KIDS_BOUNCY_MOTION,
    completionMessages: [
      'Marked as complete.',
      'Well done.',
      'Saved.',
    ],
    emptyMessage: 'Your list is clear for now.',
  },
};

export const AGE_GROUP_ORDER: AgeGroup[] = ['kids', 'teens', 'adults', 'seniors'];
