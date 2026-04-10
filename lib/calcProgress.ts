import { GoalTracker } from './types';

/** Compute progress (0–100) from the tracker's actual data, not the stored field. */
export function calcProgress(t: GoalTracker): number {
  switch (t.type) {
    case 'financial':
      return t.financial && t.financial.target > 0
        ? Math.min(100, (t.financial.current / t.financial.target) * 100)
        : 0;
    case 'checklist':
      if (!t.checklist?.length) return 0;
      return (t.checklist.filter(i => i.completed).length / t.checklist.length) * 100;
    case 'habit':
      if (!t.habit || !t.habit.targetDays) return 0;
      return Math.min(100, (t.habit.completedDates.length / t.habit.targetDays) * 100);
    case 'units':
      return t.units && t.units.target > 0
        ? Math.min(100, (t.units.current / t.units.target) * 100)
        : 0;
    default:
      return t.progress;
  }
}
