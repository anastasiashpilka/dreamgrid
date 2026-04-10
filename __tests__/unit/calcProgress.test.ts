/**
 * Unit tests for calcProgress (lib/calcProgress.ts)
 *
 * Analogue of the lab's "Unit Testing of core logic" section.
 * These run on the local JVM (Node.js) — no device or emulator needed.
 *
 * Covers all four tracker types and their edge cases.
 */
import { calcProgress } from '@/lib/calcProgress';
import { GoalTracker } from '@/lib/types';

// ─── Shared test fixture builder ──────────────────────────────────────────────

function makeTracker(overrides: Partial<GoalTracker>): GoalTracker {
  return {
    id: '1',
    userId: 'user-1',
    title: 'Test Goal',
    category: 'Career',
    type: 'financial',
    progress: 0,
    completed: false,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

// ─── Financial tracker ────────────────────────────────────────────────────────

describe('calcProgress — financial tracker', () => {
  test('returns 0 when no financial data is present', () => {
    const tracker = makeTracker({ type: 'financial' });
    expect(calcProgress(tracker)).toBe(0);
  });

  test('returns 0 when target is zero to avoid division by zero', () => {
    const tracker = makeTracker({
      type: 'financial',
      financial: { current: 500, target: 0, label: 'Saved' },
    });
    expect(calcProgress(tracker)).toBe(0);
  });

  test('computes correct percentage for partial progress', () => {
    const tracker = makeTracker({
      type: 'financial',
      financial: { current: 2500, target: 10000, label: 'Saved' },
    });
    expect(calcProgress(tracker)).toBe(25);
  });

  test('returns exactly 100 when current equals target', () => {
    const tracker = makeTracker({
      type: 'financial',
      financial: { current: 10000, target: 10000, label: 'Saved' },
    });
    expect(calcProgress(tracker)).toBe(100);
  });

  test('clamps to 100 when current exceeds target', () => {
    const tracker = makeTracker({
      type: 'financial',
      financial: { current: 15000, target: 10000, label: 'Saved' },
    });
    expect(calcProgress(tracker)).toBe(100);
  });
});

// ─── Checklist tracker ────────────────────────────────────────────────────────

describe('calcProgress — checklist tracker', () => {
  test('returns 0 when checklist is empty', () => {
    const tracker = makeTracker({ type: 'checklist', checklist: [] });
    expect(calcProgress(tracker)).toBe(0);
  });

  test('returns 0 when checklist is undefined', () => {
    const tracker = makeTracker({ type: 'checklist' });
    expect(calcProgress(tracker)).toBe(0);
  });

  test('returns 0 when no items are completed', () => {
    const tracker = makeTracker({
      type: 'checklist',
      checklist: [
        { id: '1', text: 'Step one', completed: false },
        { id: '2', text: 'Step two', completed: false },
      ],
    });
    expect(calcProgress(tracker)).toBe(0);
  });

  test('returns 50 when half the items are completed', () => {
    const tracker = makeTracker({
      type: 'checklist',
      checklist: [
        { id: '1', text: 'Step one', completed: true },
        { id: '2', text: 'Step two', completed: false },
      ],
    });
    expect(calcProgress(tracker)).toBe(50);
  });

  test('returns 100 when all items are completed', () => {
    const tracker = makeTracker({
      type: 'checklist',
      checklist: [
        { id: '1', text: 'Step one', completed: true },
        { id: '2', text: 'Step two', completed: true },
        { id: '3', text: 'Step three', completed: true },
      ],
    });
    expect(calcProgress(tracker)).toBe(100);
  });
});

// ─── Habit tracker ────────────────────────────────────────────────────────────

describe('calcProgress — habit tracker', () => {
  test('returns 0 when habit data is missing', () => {
    const tracker = makeTracker({ type: 'habit' });
    expect(calcProgress(tracker)).toBe(0);
  });

  test('returns 0 when targetDays is 0 to avoid division by zero', () => {
    const tracker = makeTracker({
      type: 'habit',
      habit: { frequency: 'daily', targetDays: 0, completedDates: ['2024-01-01'] },
    });
    expect(calcProgress(tracker)).toBe(0);
  });

  test('returns 0 when no dates have been completed', () => {
    const tracker = makeTracker({
      type: 'habit',
      habit: { frequency: 'daily', targetDays: 30, completedDates: [] },
    });
    expect(calcProgress(tracker)).toBe(0);
  });

  test('computes correct percentage for partial habit completion', () => {
    const tracker = makeTracker({
      type: 'habit',
      habit: {
        frequency: 'daily',
        targetDays: 30,
        completedDates: ['2024-01-01', '2024-01-02', '2024-01-03'],
      },
    });
    expect(calcProgress(tracker)).toBeCloseTo(10, 1);
  });

  test('clamps to 100 when completedDates exceed targetDays', () => {
    const tracker = makeTracker({
      type: 'habit',
      habit: {
        frequency: 'daily',
        targetDays: 2,
        completedDates: ['2024-01-01', '2024-01-02', '2024-01-03'],
      },
    });
    expect(calcProgress(tracker)).toBe(100);
  });
});

// ─── Fallback / default branch ───────────────────────────────────────────────

describe('calcProgress — unknown tracker type (default branch)', () => {
  test('returns the stored progress value for an unrecognised type', () => {
    // Cast to `any` because TypeScript does not allow unknown TrackerType values;
    // the `default` branch in calcProgress exists as a runtime safety net.
    const tracker = makeTracker({ type: 'notes' as any, progress: 77 });
    expect(calcProgress(tracker)).toBe(77);
  });
});

// ─── Units tracker ────────────────────────────────────────────────────────────

describe('calcProgress — units tracker', () => {
  test('returns 0 when units data is missing', () => {
    const tracker = makeTracker({ type: 'units' });
    expect(calcProgress(tracker)).toBe(0);
  });

  test('returns 0 when target is 0 to avoid division by zero', () => {
    const tracker = makeTracker({
      type: 'units',
      units: { current: 5, target: 0, unit: 'km' },
    });
    expect(calcProgress(tracker)).toBe(0);
  });

  test('computes correct percentage for partial units progress', () => {
    const tracker = makeTracker({
      type: 'units',
      units: { current: 25, target: 100, unit: 'pages' },
    });
    expect(calcProgress(tracker)).toBe(25);
  });

  test('returns exactly 100 when current equals target', () => {
    const tracker = makeTracker({
      type: 'units',
      units: { current: 42, target: 42, unit: 'sessions' },
    });
    expect(calcProgress(tracker)).toBe(100);
  });

  test('clamps to 100 when current exceeds target', () => {
    const tracker = makeTracker({
      type: 'units',
      units: { current: 150, target: 100, unit: 'km' },
    });
    expect(calcProgress(tracker)).toBe(100);
  });
});
