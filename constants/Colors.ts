// Legacy Colors – kept for backward compatibility with Expo Router starter
// Use constants/Theme.ts for all new DreamGrid theming

import { Palette } from './Theme';

const tintColorLight = Palette.emerald700;
const tintColorDark = Palette.emerald400;

export default {
  light: {
    text: Palette.lightText,
    background: Palette.lightBg,
    tint: tintColorLight,
    tabIconDefault: '#9CA3AF',
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: Palette.textPrimary,
    background: Palette.bgDeep,
    tint: tintColorDark,
    tabIconDefault: Palette.textMuted,
    tabIconSelected: tintColorDark,
  },
};
