/**
 * Unit tests for constants/Theme.ts
 *
 * Tests the getColors() function and token exports —
 * the design-system layer that every component depends on.
 * Runs locally (Node.js), no device required.
 */
import { FontSize, Palette, Radius, Spacing, getColors } from '@/constants/Theme';

// ─── getColors — dark scheme ──────────────────────────────────────────────────

describe('getColors — dark scheme', () => {
  const colors = getColors('dark');

  test('returns dark background color', () => {
    expect(colors.bg).toBe(Palette.bgDeep);
  });

  test('returns dark card color', () => {
    expect(colors.card).toBe(Palette.bgCard);
  });

  test('returns light text on dark background', () => {
    expect(colors.text).toBe(Palette.textPrimary);
  });

  test('isDark resolves emerald accent correctly', () => {
    expect(colors.emerald).toBe(Palette.emerald500);
  });

  test('error color is consistent regardless of scheme', () => {
    expect(colors.error).toBe(Palette.error);
  });
});

// ─── getColors — light scheme ─────────────────────────────────────────────────

describe('getColors — light scheme', () => {
  const colors = getColors('light');

  test('returns light background color', () => {
    expect(colors.bg).toBe(Palette.lightBg);
  });

  test('returns white card color', () => {
    expect(colors.card).toBe(Palette.lightCard);
  });

  test('returns dark text on light background', () => {
    expect(colors.text).toBe(Palette.lightText);
  });

  test('error color is consistent regardless of scheme', () => {
    expect(colors.error).toBe(Palette.error);
  });
});

// ─── Scheme contrast: dark ≠ light ───────────────────────────────────────────

describe('getColors — dark and light schemes differ on key tokens', () => {
  const dark = getColors('dark');
  const light = getColors('light');

  test('backgrounds differ between schemes', () => {
    expect(dark.bg).not.toBe(light.bg);
  });

  test('text colors differ between schemes', () => {
    expect(dark.text).not.toBe(light.text);
  });

  test('card colors differ between schemes', () => {
    expect(dark.card).not.toBe(light.card);
  });
});

// ─── Design tokens ────────────────────────────────────────────────────────────

describe('Spacing tokens', () => {
  test('xs is smaller than sm', () => {
    expect(Spacing.xs).toBeLessThan(Spacing.sm);
  });

  test('sm is smaller than base', () => {
    expect(Spacing.sm).toBeLessThan(Spacing.base);
  });

  test('all tokens are positive numbers', () => {
    Object.values(Spacing).forEach(v => expect(v).toBeGreaterThan(0));
  });
});

describe('Radius tokens', () => {
  test('sm is smaller than md', () => {
    expect(Radius.sm).toBeLessThan(Radius.md);
  });

  test('full is a very large value (pill shapes)', () => {
    expect(Radius.full).toBeGreaterThanOrEqual(999);
  });
});

describe('FontSize tokens', () => {
  test('xs is smaller than base', () => {
    expect(FontSize.xs).toBeLessThan(FontSize.base);
  });

  test('all sizes are positive', () => {
    Object.values(FontSize).forEach(v => expect(v).toBeGreaterThan(0));
  });
});
