import { Platform } from 'react-native';

export const COLORS = {
  canvas: '#F7F7F5',
  surface: '#FFFFFF',
  surfaceMuted: '#EFECE6',
  surfacePressed: '#E7E4DC',
  ink: '#111111',
  inkSecondary: '#52525B',
  inkMuted: '#71717A',
  border: '#111111',
  borderSubtle: '#E4E4E7',
  accent: '#2563EB',
  success: '#16A34A',
  danger: '#DC2626',
  white: '#FFFFFF',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const RADII = {
  sm: 6,
  md: 10,
  lg: 14,
  pill: 999,
} as const;

export const SHADOW_OFFSET = {
  sm: 2,
  md: 3,
} as const;

export const FONTS = {
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'monospace',
  }),
} as const;
