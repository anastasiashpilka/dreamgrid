/**
 * UI tests for components/TrackerCard.tsx
 *
 * Analogue of the lab's "Testing Compose UI" section.
 * Tests three meaningful states: initial (0%), partial progress, and complete (100%).
 * Uses React Native Testing Library — renders components without a physical device.
 */
import { GoalTracker } from '@/lib/types';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

// ─── Mocks ────────────────────────────────────────────────────────────────────

// ThemeContext — provide a fixed dark palette so tests aren't
// flaky due to system appearance settings (mirrors the lab's fake/mock pattern)
jest.mock('@/context/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      bg: '#0B1512',
      card: '#111E17',
      surface: '#162A1F',
      elevated: '#1C3527',
      text: '#F0FDF4',
      textSec: '#86EFAC',
      textMuted: '#4B7062',
      border: '#1D3529',
      borderLight: '#254A38',
      emerald: '#10B981',
      emeraldLight: '#34D399',
      emeraldDark: '#047857',
      gold: '#F59E0B',
      error: '#EF4444',
    },
    isDark: true,
    scheme: 'dark',
  }),
}));

// Native modules unavailable in Node.js
jest.mock('@/hooks/useShareToStories', () => ({
  useShareToStories: () => ({ share: jest.fn(), isCapturing: false }),
}));

jest.mock('@/services/notificationService', () => ({
  notifyTrackerComplete: jest.fn(() => Promise.resolve()),
}));

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// ─── Fixture builder ──────────────────────────────────────────────────────────

function makeTracker(overrides: Partial<GoalTracker>): GoalTracker {
  return {
    id: '1',
    userId: 'user-1',
    title: 'Save for Vacation',
    category: 'Wealth',
    type: 'financial',
    progress: 0,
    completed: false,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

// ─── Import component after mocks ─────────────────────────────────────────────

import TrackerCard from '@/components/TrackerCard';

const noop = jest.fn();

// ─── State 1: initial / 0% progress ─────────────────────────────────────────

describe('TrackerCard — initial loading state (0% progress)', () => {
  test('renders the tracker title', () => {
    const tracker = makeTracker({
      financial: { current: 0, target: 10000, label: 'Saved' },
    });
    render(<TrackerCard tracker={tracker} onUpdate={noop} onDelete={noop} />);
    expect(screen.getByText('Save for Vacation')).toBeTruthy();
  });

  test('displays 0% in the progress indicator', () => {
    const tracker = makeTracker({
      financial: { current: 0, target: 10000, label: 'Saved' },
    });
    render(<TrackerCard tracker={tracker} onUpdate={noop} onDelete={noop} />);
    expect(screen.getByText('0%')).toBeTruthy();
  });

  test('does not display "Goal Achieved!" badge', () => {
    const tracker = makeTracker({
      financial: { current: 0, target: 10000, label: 'Saved' },
    });
    render(<TrackerCard tracker={tracker} onUpdate={noop} onDelete={noop} />);
    expect(screen.queryByText('Goal Achieved!')).toBeNull();
  });
});

// ─── State 2: partial progress ────────────────────────────────────────────────

describe('TrackerCard — state with content (partial progress)', () => {
  test('renders the tracker title', () => {
    const tracker = makeTracker({
      financial: { current: 2500, target: 10000, label: 'Saved' },
    });
    render(<TrackerCard tracker={tracker} onUpdate={noop} onDelete={noop} />);
    expect(screen.getByText('Save for Vacation')).toBeTruthy();
  });

  test('displays computed progress percentage (25%)', () => {
    const tracker = makeTracker({
      financial: { current: 2500, target: 10000, label: 'Saved' },
    });
    render(<TrackerCard tracker={tracker} onUpdate={noop} onDelete={noop} />);
    expect(screen.getByText('25%')).toBeTruthy();
  });

  test('does not show completion badge for partial progress', () => {
    const tracker = makeTracker({
      financial: { current: 2500, target: 10000, label: 'Saved' },
    });
    render(<TrackerCard tracker={tracker} onUpdate={noop} onDelete={noop} />);
    expect(screen.queryByText('Goal Achieved!')).toBeNull();
  });

  test('shows the tracker category', () => {
    const tracker = makeTracker({
      financial: { current: 2500, target: 10000, label: 'Saved' },
    });
    render(<TrackerCard tracker={tracker} onUpdate={noop} onDelete={noop} />);
    expect(screen.getByText('Wealth')).toBeTruthy();
  });
});

// ─── State 3: complete (100%) ────────────────────────────────────────────────

describe('TrackerCard — completed state (100% progress)', () => {
  test('displays 100% in the progress indicator', () => {
    const tracker = makeTracker({
      progress: 100,
      completed: true,
      financial: { current: 10000, target: 10000, label: 'Saved' },
    });
    render(<TrackerCard tracker={tracker} onUpdate={noop} onDelete={noop} />);
    expect(screen.getByText('100%')).toBeTruthy();
  });

  test('shows "Goal Achieved!" completion badge', () => {
    const tracker = makeTracker({
      progress: 100,
      completed: true,
      financial: { current: 10000, target: 10000, label: 'Saved' },
    });
    render(<TrackerCard tracker={tracker} onUpdate={noop} onDelete={noop} />);
    expect(screen.getByText('Goal Achieved!')).toBeTruthy();
  });

  test('shows the Instagram share button when complete', () => {
    const tracker = makeTracker({
      progress: 100,
      completed: true,
      financial: { current: 10000, target: 10000, label: 'Saved' },
    });
    render(<TrackerCard tracker={tracker} onUpdate={noop} onDelete={noop} />);
    expect(screen.getByText('Share Success to IG Stories')).toBeTruthy();
  });
});

// ─── Checklist tracker rendering ──────────────────────────────────────────────

describe('TrackerCard — checklist tracker type', () => {
  test('renders each checklist item', () => {
    const tracker = makeTracker({
      type: 'checklist',
      checklist: [
        { id: '1', text: 'Book flights', completed: false },
        { id: '2', text: 'Reserve hotel', completed: true },
      ],
    });
    render(<TrackerCard tracker={tracker} onUpdate={noop} onDelete={noop} />);
    expect(screen.getByText('Book flights')).toBeTruthy();
    expect(screen.getByText('Reserve hotel')).toBeTruthy();
  });

  test('shows the "Add item" button when no item is being added', () => {
    const tracker = makeTracker({
      type: 'checklist',
      checklist: [],
    });
    render(<TrackerCard tracker={tracker} onUpdate={noop} onDelete={noop} />);
    expect(screen.getByText('Add item')).toBeTruthy();
  });
});

// ─── Units tracker rendering ─────────────────────────────────────────────────
// Covers lines 382-426 in TrackerCard.tsx (units JSX branch — previously 0%)

describe('TrackerCard — units tracker type', () => {
  test('renders the current units value', () => {
    const tracker = makeTracker({
      type: 'units',
      units: { current: 25, target: 100, unit: 'pages' },
    });
    render(<TrackerCard tracker={tracker} onUpdate={noop} onDelete={noop} />);
    expect(screen.getByText('25')).toBeTruthy();
  });

  test('renders the target and unit label', () => {
    const tracker = makeTracker({
      type: 'units',
      units: { current: 25, target: 100, unit: 'pages' },
    });
    render(<TrackerCard tracker={tracker} onUpdate={noop} onDelete={noop} />);
    expect(screen.getByText(/100 pages/)).toBeTruthy();
  });

  test('displays the computed progress percentage', () => {
    const tracker = makeTracker({
      type: 'units',
      units: { current: 25, target: 100, unit: 'pages' },
    });
    render(<TrackerCard tracker={tracker} onUpdate={noop} onDelete={noop} />);
    expect(screen.getByText('25%')).toBeTruthy();
  });
});

// ─── Financial edit-mode interaction ─────────────────────────────────────────
// Covers lines 135-150, 193-254 in TrackerCard.tsx (startEditingAmount / saveCurrentAmount)

describe('TrackerCard — financial amount editing', () => {
  test('tapping the amount row enters edit mode and shows Done button', () => {
    const tracker = makeTracker({
      financial: { current: 500, target: 10000, label: 'Saved' },
    });
    render(<TrackerCard tracker={tracker} onUpdate={noop} onDelete={noop} />);
    // The view-mode amount is a TouchableOpacity containing "$500"
    fireEvent.press(screen.getByText('$500'));
    expect(screen.getByText('Done')).toBeTruthy();
  });

  test('pressing Done calls onUpdate with the current financial value', () => {
    const onUpdate = jest.fn();
    const tracker = makeTracker({
      financial: { current: 500, target: 10000, label: 'Saved' },
    });
    render(<TrackerCard tracker={tracker} onUpdate={onUpdate} onDelete={noop} />);
    fireEvent.press(screen.getByText('$500'));
    fireEvent.press(screen.getByText('Done'));
    expect(onUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'financial',
        financial: expect.objectContaining({ current: 500 }),
      }),
    );
  });
});

// ─── Checklist interaction ────────────────────────────────────────────────────
// Covers lines 114-123, 283-327 in TrackerCard.tsx (addCheckItem / addingItem UI)

describe('TrackerCard — checklist add-item interaction', () => {
  test('pressing "Add item" reveals the text input', () => {
    const tracker = makeTracker({ type: 'checklist', checklist: [] });
    render(<TrackerCard tracker={tracker} onUpdate={noop} onDelete={noop} />);
    fireEvent.press(screen.getByText('Add item'));
    expect(screen.getByPlaceholderText('New item…')).toBeTruthy();
  });

  test('typing and pressing Add calls onUpdate with the new item', () => {
    const onUpdate = jest.fn();
    const tracker = makeTracker({ type: 'checklist', checklist: [] });
    render(<TrackerCard tracker={tracker} onUpdate={onUpdate} onDelete={noop} />);
    fireEvent.press(screen.getByText('Add item'));
    fireEvent.changeText(screen.getByPlaceholderText('New item…'), 'Buy tickets');
    fireEvent.press(screen.getByText('Add'));
    expect(onUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        checklist: expect.arrayContaining([
          expect.objectContaining({ text: 'Buy tickets', completed: false }),
        ]),
      }),
    );
  });

  test('pressing Add with empty input does not call onUpdate', () => {
    const onUpdate = jest.fn();
    const tracker = makeTracker({ type: 'checklist', checklist: [] });
    render(<TrackerCard tracker={tracker} onUpdate={onUpdate} onDelete={noop} />);
    fireEvent.press(screen.getByText('Add item'));
    // Input left empty — addCheckItem has a guard: if (!newItem.trim()) return
    fireEvent.press(screen.getByText('Add'));
    expect(onUpdate).not.toHaveBeenCalled();
  });
});

// ─── Habit mark-today interaction ─────────────────────────────────────────────
// Covers lines 154-163 in TrackerCard.tsx (markHabitToday handler)

describe('TrackerCard — habit mark-today interaction', () => {
  test('pressing "Mark today as done" calls onUpdate with today in completedDates', () => {
    const onUpdate = jest.fn();
    const tracker = makeTracker({
      type: 'habit',
      habit: { frequency: 'daily', targetDays: 30, completedDates: [] },
    });
    render(<TrackerCard tracker={tracker} onUpdate={onUpdate} onDelete={noop} />);
    fireEvent.press(screen.getByText('Mark today as done'));
    const today = new Date().toISOString().split('T')[0];
    expect(onUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        habit: expect.objectContaining({ completedDates: [today] }),
      }),
    );
  });

  test('pressing "Completed today" removes today from completedDates (toggle off)', () => {
    const onUpdate = jest.fn();
    const today = new Date().toISOString().split('T')[0];
    const tracker = makeTracker({
      type: 'habit',
      habit: { frequency: 'daily', targetDays: 30, completedDates: [today] },
    });
    render(<TrackerCard tracker={tracker} onUpdate={onUpdate} onDelete={noop} />);
    fireEvent.press(screen.getByText('Completed today ✓'));
    expect(onUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        habit: expect.objectContaining({ completedDates: [] }),
      }),
    );
  });
});

// ─── Habit tracker rendering ──────────────────────────────────────────────────

describe('TrackerCard — habit tracker type', () => {
  test('renders the streak badge and mark-today button', () => {
    const tracker = makeTracker({
      type: 'habit',
      habit: {
        frequency: 'daily',
        targetDays: 30,
        completedDates: [],
      },
    });
    render(<TrackerCard tracker={tracker} onUpdate={noop} onDelete={noop} />);
    expect(screen.getByText('0 day streak')).toBeTruthy();
    expect(screen.getByText('Mark today as done')).toBeTruthy();
  });

  test('shows "Completed today" when today is already marked', () => {
    const today = new Date().toISOString().split('T')[0];
    const tracker = makeTracker({
      type: 'habit',
      habit: {
        frequency: 'daily',
        targetDays: 30,
        completedDates: [today],
      },
    });
    render(<TrackerCard tracker={tracker} onUpdate={noop} onDelete={noop} />);
    expect(screen.getByText('Completed today ✓')).toBeTruthy();
  });
});
