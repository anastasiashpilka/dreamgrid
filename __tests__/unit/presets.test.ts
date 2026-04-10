/**
 * Unit tests for lib/presets.ts
 *
 * Verifies that category color and goal-preset data are structurally sound.
 * Runs locally (Node.js), no device required.
 */
import { CATEGORY_COLORS, GOAL_PRESETS } from '@/lib/presets';
import { Category } from '@/lib/types';

const ALL_CATEGORIES: Category[] = ['Career', 'Health', 'Wealth', 'Social', 'Personal'];

// ─── CATEGORY_COLORS ──────────────────────────────────────────────────────────

describe('CATEGORY_COLORS', () => {
  test('has an entry for every category', () => {
    ALL_CATEGORIES.forEach(cat => {
      expect(CATEGORY_COLORS).toHaveProperty(cat);
    });
  });

  test('all color values are valid hex strings', () => {
    const hexRegex = /^#[0-9A-Fa-f]{6}$/;
    ALL_CATEGORIES.forEach(cat => {
      expect(CATEGORY_COLORS[cat]).toMatch(hexRegex);
    });
  });

  test('all category colors are distinct', () => {
    const values = Object.values(CATEGORY_COLORS);
    const unique = new Set(values);
    expect(unique.size).toBe(values.length);
  });
});

// ─── GOAL_PRESETS ─────────────────────────────────────────────────────────────

describe('GOAL_PRESETS', () => {
  test('list is non-empty', () => {
    expect(GOAL_PRESETS.length).toBeGreaterThan(0);
  });

  test('every preset has a unique id', () => {
    const ids = GOAL_PRESETS.map(p => p.id);
    const unique = new Set(ids);
    expect(unique.size).toBe(ids.length);
  });

  test('every preset belongs to a valid category', () => {
    GOAL_PRESETS.forEach(p => {
      expect(ALL_CATEGORIES).toContain(p.category);
    });
  });

  test('every preset has a non-empty title', () => {
    GOAL_PRESETS.forEach(p => {
      expect(p.title.trim().length).toBeGreaterThan(0);
    });
  });

  test('every preset has at least one milestone', () => {
    GOAL_PRESETS.forEach(p => {
      expect(p.milestones.length).toBeGreaterThan(0);
    });
  });

  test('financial_target is either null or a positive number', () => {
    GOAL_PRESETS.forEach(p => {
      if (p.financial_target !== null) {
        expect(p.financial_target).toBeGreaterThan(0);
      }
    });
  });
});
