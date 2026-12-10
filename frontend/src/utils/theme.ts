export const COLORS = {
  primary: '#0B5ED7',
  primaryDark: '#084298',
  primaryLight: '#E8F1FF',
  secondary: '#15803D',
  secondaryDark: '#166534',
  secondaryLight: '#E8F8EE',
  background: '#F4F8FC',
  surface: '#FFFFFF',
  border: '#CBD5E1',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textOnPrimary: '#FFFFFF',
  error: '#B91C1C',
  errorLight: '#FEE2E2',
  warning: '#B45309',
  warningLight: '#FEF3C7',
  muted: '#94A3B8',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const RADII = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 999,
} as const;

export const TYPOGRAPHY = {
  title: {
    fontSize: 28,
    fontWeight: '700' as const,
    lineHeight: 36,
    color: COLORS.textPrimary,
  },
  heading: {
    fontSize: 22,
    fontWeight: '700' as const,
    lineHeight: 30,
    color: COLORS.textPrimary,
  },
  subheading: {
    fontSize: 18,
    fontWeight: '600' as const,
    lineHeight: 26,
    color: COLORS.textPrimary,
  },
  body: {
    fontSize: 16,
    fontWeight: '400' as const,
    lineHeight: 24,
    color: COLORS.textPrimary,
  },
  caption: {
    fontSize: 14,
    fontWeight: '500' as const,
    lineHeight: 22,
    color: COLORS.textSecondary,
  },
  button: {
    fontSize: 18,
    fontWeight: '700' as const,
    lineHeight: 24,
  },
} as const;
