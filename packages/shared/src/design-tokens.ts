/**
 * Daylight & Hygiene Design System
 * Clean, calm, high-contrast visual tokens inspired by Pronto & SweepSouth.
 * Strictly light-first: crisp white surfaces, deep slate text, fresh teal primary.
 */
export const designTokens = {
  colors: {
    bgCanvas: '#FFFFFF',
    bgSurface: '#F7F9F8',
    bgMuted: '#EEF3F1',
    border: '#E2E8F0',
    borderStrong: '#CBD5E1',

    textPrimary: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#64748B',
    textInverse: '#FFFFFF',

    brandPrimary: '#0284C7', // Fresh Ocean Blue (water, hygiene, trust)
    brandPrimaryHover: '#0369A1',
    brandPrimarySoft: '#E0F2FE',

    instantAccent: '#D97706', // Warm Amber (Instant 15-min & star ratings)
    instantSoft: '#FEF3C7',

    success: '#16A34A',
    successSoft: '#DCFCE7',
    warning: '#CA8A04',
    warningSoft: '#FEF9C3',
    danger: '#DC2626',
    dangerSoft: '#FEE2E2',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    pill: 999,
  },
  typography: {
    fontFamilySans: 'Plus Jakarta Sans, Inter, system-ui, sans-serif',
  },
} as const;

export type DesignTokens = typeof designTokens;
