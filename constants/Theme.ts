export const Palette = {
  // Backgrounds
  bgDeep: '#0B1512',
  bgCard: '#111E17',
  bgSurface: '#162A1F',
  bgElevated: '#1C3527',

  // Emerald scale
  emerald900: '#064E3B',
  emerald700: '#047857',
  emerald500: '#10B981',
  emerald400: '#34D399',
  emerald300: '#6EE7B7',
  emerald200: '#A7F3D0',

  // Gold
  gold: '#F59E0B',
  goldDark: '#D97706',
  goldLight: '#FCD34D',

  // Text
  textPrimary: '#F0FDF4',
  textSecondary: '#86EFAC',
  textMuted: '#4B7062',
  textDim: '#2D5043',

  // Borders
  border: '#1D3529',
  borderLight: '#254A38',

  // Semantic
  error: '#EF4444',
  success: '#22C55E',
  warning: '#F59E0B',

  // Light mode overrides
  lightBg: '#F0FDF4',
  lightCard: '#FFFFFF',
  lightSurface: '#ECFDF5',
  lightText: '#064E3B',
  lightTextSec: '#047857',
  lightBorder: '#D1FAE5',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  full: 999,
} as const;

export const FontSize = {
  xs: 11,
  sm: 13,
  base: 15,
  md: 17,
  lg: 20,
  xl: 24,
  xxl: 30,
  xxxl: 38,
} as const;

export type ColorScheme = 'dark' | 'light';

export function getColors(scheme: ColorScheme) {
  const dark = scheme === 'dark';
  return {
    bg: dark ? Palette.bgDeep : Palette.lightBg,
    card: dark ? Palette.bgCard : Palette.lightCard,
    surface: dark ? Palette.bgSurface : Palette.lightSurface,
    elevated: dark ? Palette.bgElevated : '#E6F9EF',
    text: dark ? Palette.textPrimary : Palette.lightText,
    textSec: dark ? Palette.textSecondary : Palette.lightTextSec,
    textMuted: dark ? Palette.textMuted : '#6B7280',
    border: dark ? Palette.border : Palette.lightBorder,
    borderLight: dark ? Palette.borderLight : '#BBF7D0',
    emerald: Palette.emerald500,
    emeraldLight: Palette.emerald400,
    emeraldDark: Palette.emerald700,
    gold: Palette.gold,
    error: Palette.error,
  };
}
