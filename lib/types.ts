export type SlotCount = 4 | 6 | 8;

export interface VisionSlot {
  id: string;
  imageUri?: string;
  label?: string;
  aiPrompt?: string;
  /** ID of the GoalTracker linked to this slot */
  trackerId?: string;
  /** Inline note for this slot */
  note?: string;
}

export interface VisionBoard {
  id: string;
  userId: string;
  title: string;
  layout: SlotCount;
  slots: VisionSlot[];
  category: Category;
  createdAt: string;
  updatedAt: string;
}

export type Category = 'Career' | 'Health' | 'Wealth' | 'Social' | 'Personal';
export type TrackerType = 'financial' | 'checklist' | 'habit' | 'units';

// ─── Type-specific payload interfaces ────────────────────────────────────────

export interface FinancialTracker {
  current: number;
  target: number;
  label: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface HabitTracker {
  /** How often the habit is targeted */
  frequency: 'daily' | 'weekly' | 'monthly';
  /** Total days that constitute 100% (e.g. 30-day challenge) */
  targetDays: number;
  /** ISO date strings ('YYYY-MM-DD') when the habit was marked complete */
  completedDates: string[];
}

export interface UnitsTracker {
  current: number;
  target: number;
  /** Name of the unit, e.g. 'pages', 'km', 'hours' */
  unit: string;
}

/** Passed from the creation form to pre-populate type-specific data */
export interface TrackerInitData {
  financial?: FinancialTracker;
  checklist?: ChecklistItem[];
  habit?: HabitTracker;
  units?: UnitsTracker;
}

// ─── Core tracker entity ──────────────────────────────────────────────────────

export interface GoalTracker {
  id: string;
  userId: string;
  visionBoardId?: string;
  title: string;
  category: Category;
  type: TrackerType;
  financial?: FinancialTracker;
  checklist?: ChecklistItem[];
  habit?: HabitTracker;
  units?: UnitsTracker;
  /** Legacy free-text notes field */
  notes?: string;
  progress: number; // 0–100
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── Stats / activity ─────────────────────────────────────────────────────────

export interface WeeklyActivity {
  dayIndex: number; // 0=Mon … 6=Sun
  hasActivity: boolean;
  date: string;
}

export interface Stats {
  overallProgress: number;
  totalGoals: number;
  achieved: number;
  categories: Record<Category, number>;
  weeklyActivity: WeeklyActivity[];
  streak: number;
}
