/**
 * context/TrackersContext.tsx — Робота з трекерами (SQLite спочатку, Supabase синхронізація)
 *
 * Така ж стратегія, як і у VisionsContext:
 *   1. Читання SQLite при монтажу (миттєво)
 *   2. Синхронізація з Supabase у фоновому режимі
 *   3. Мутації йдуть у SQLite + віддалено (тиха помилка при віддаленому записі)
 */

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { GoalTracker, Category, TrackerType, TrackerInitData } from '@/lib/types';
import { fetchTrackers, upsertTracker, deleteTracker } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import {
  getAllTrackers,
  upsertLocalTracker,
  deleteLocalTracker,
  LocalTracker,
} from '@/lib/db';

// ─── Type helpers ─────────────────────────────────────────────────────────────

function parseJson<T>(val: unknown): T | undefined {
  if (!val) return undefined;
  if (typeof val === 'string') {
    try { return JSON.parse(val) as T; } catch { return undefined; }
  }
  return val as T;
}

function localToTracker(row: LocalTracker): GoalTracker {
  return {
    id: row.id,
    userId: row.user_id,
    visionBoardId: row.vision_board_id ?? undefined,
    title: row.title,
    category: row.category as Category,
    type: row.type as TrackerType,
    financial: parseJson(row.financial),
    checklist: parseJson(row.checklist),
    habit: parseJson(row.habit),
    units: parseJson(row.units),
    notes: row.notes ?? undefined,
    progress: row.progress,
    completed: Boolean(row.completed),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function remoteToLocal(r: Record<string, unknown>): LocalTracker {
  const s = (v: unknown) => (v == null ? null : typeof v === 'string' ? v : JSON.stringify(v));
  return {
    id: r.id as string,
    user_id: r.user_id as string,
    vision_board_id: (r.vision_board_id as string | null) ?? null,
    title: r.title as string,
    category: (r.category as string) ?? 'Personal',
    type: (r.type as string) ?? 'checklist',
    financial: s(r.financial),
    checklist: s(r.checklist),
    habit: s(r.habit),
    units: s(r.units),
    notes: (r.notes as string | null) ?? null,
    progress: (r.progress as number) ?? 0,
    completed: r.completed ? 1 : 0,
    created_at: r.created_at as string,
    updated_at: r.updated_at as string,
    synced_at: new Date().toISOString(),
  };
}

function trackerToLocal(t: GoalTracker): LocalTracker {
  const s = (v: unknown) => (v == null ? null : JSON.stringify(v));
  return {
    id: t.id,
    user_id: t.userId,
    vision_board_id: t.visionBoardId ?? null,
    title: t.title,
    category: t.category,
    type: t.type,
    financial: s(t.financial),
    checklist: s(t.checklist),
    habit: s(t.habit),
    units: s(t.units),
    notes: t.notes ?? null,
    progress: t.progress,
    completed: t.completed ? 1 : 0,
    created_at: t.createdAt,
    updated_at: t.updatedAt,
    synced_at: null,
  };
}

function newTracker(
  userId: string,
  title: string,
  category: Category,
  type: TrackerType,
  visionBoardId?: string,
  init?: TrackerInitData,
): GoalTracker {
  const now = new Date().toISOString();
  const base: GoalTracker = {
    id: Date.now().toString(),
    userId,
    visionBoardId,
    title,
    category,
    type,
    progress: 0,
    completed: false,
    createdAt: now,
    updatedAt: now,
  };
  if (type === 'financial') base.financial = init?.financial ?? { current: 0, target: 1000, label: 'Goal' };
  if (type === 'checklist') base.checklist = init?.checklist ?? [];
  if (type === 'habit') base.habit = init?.habit ?? { frequency: 'daily', targetDays: 30, completedDates: [] };
  if (type === 'units') base.units = init?.units ?? { current: 0, target: 100, unit: 'units' };
  return base;
}

// ─── Context ──────────────────────────────────────────────────────────────────

interface TrackersContextValue {
  trackers: GoalTracker[];
  loading: boolean;
  error: string | null;
  addTracker: (
    title: string,
    category: Category,
    type: TrackerType,
    visionBoardId?: string,
    init?: TrackerInitData,
  ) => Promise<string>;
  updateTracker: (t: GoalTracker) => Promise<void>;
  removeTracker: (id: string) => Promise<void>;
  reload: () => Promise<void>;
}

const TrackersContext = createContext<TrackersContextValue | null>(null);

export function TrackersProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [trackers, setTrackers] = useState<GoalTracker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const syncedRef = useRef(false);

  // ── Step 1: SQLite ──────────────────────────────────────────────────────────
  const loadFromLocal = useCallback(() => {
    if (!user) { setLoading(false); return; }
    try {
      const rows = getAllTrackers(user.id);
      setTrackers(rows.map(localToTracker));
    } catch (e) {
      console.warn('[TrackersContext] SQLite read failed:', e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // ── Step 2: Supabase background sync ────────────────────────────────────────
  const syncFromRemote = useCallback(async () => {
    if (!user || syncedRef.current) return;
    try {
      const raw = await fetchTrackers(user.id);
      if (!raw?.length) return;
      const synced: GoalTracker[] = raw.map(r => {
        const local = remoteToLocal(r);
        upsertLocalTracker(local);
        return localToTracker(local);
      });
      setTrackers(prev => {
        const remoteIds = new Set(synced.map(t => t.id));
        const localOnly = prev.filter(t => !remoteIds.has(t.id));
        return [...synced, ...localOnly];
      });
      syncedRef.current = true;
    } catch (e: unknown) {
      console.warn('[TrackersContext] remote sync skipped:', (e as Error).message);
    }
  }, [user]);

  useEffect(() => {
    syncedRef.current = false;
    loadFromLocal();
  }, [loadFromLocal]);

  useEffect(() => {
    if (!loading) syncFromRemote();
  }, [loading, syncFromRemote]);

  const reload = useCallback(async () => {
    syncedRef.current = false;
    loadFromLocal();
    await syncFromRemote();
  }, [loadFromLocal, syncFromRemote]);

  // ── Mutations ───────────────────────────────────────────────────────────────

  const addTracker = useCallback(
    async (
      title: string,
      category: Category,
      type: TrackerType,
      visionBoardId?: string,
      init?: TrackerInitData,
    ): Promise<string> => {
      if (!user) return '';
      const t = newTracker(user.id, title, category, type, visionBoardId, init);
      upsertLocalTracker(trackerToLocal(t));
      setTrackers(prev => [t, ...prev]);
      upsertTracker({
        id: t.id,
        user_id: user.id,
        vision_board_id: t.visionBoardId ?? null,
        title: t.title,
        category: t.category,
        type: t.type,
        financial: t.financial ?? null,
        checklist: t.checklist ?? null,
        habit: t.habit ?? null,
        units: t.units ?? null,
        notes: t.notes ?? null,
        progress: t.progress,
        completed: t.completed,
      }).catch(e => console.warn('[TrackersContext] addTracker remote failed:', e));
      return t.id;
    },
    [user],
  );

  const updateTracker = useCallback(async (t: GoalTracker) => {
    const updated = { ...t, updatedAt: new Date().toISOString() };
    upsertLocalTracker(trackerToLocal(updated));
    setTrackers(prev => prev.map(x => (x.id === updated.id ? updated : x)));
    upsertTracker({
      id: updated.id,
      user_id: updated.userId,
      vision_board_id: updated.visionBoardId ?? null,
      title: updated.title,
      category: updated.category,
      type: updated.type,
      financial: updated.financial ?? null,
      checklist: updated.checklist ?? null,
      habit: updated.habit ?? null,
      units: updated.units ?? null,
      notes: updated.notes ?? null,
      progress: updated.progress,
      completed: updated.completed,
    }).catch(e => console.warn('[TrackersContext] updateTracker remote failed:', e));
  }, []);

  const removeTracker = useCallback(async (id: string) => {
    deleteLocalTracker(id);
    setTrackers(prev => prev.filter(t => t.id !== id));
    deleteTracker(id).catch(e => console.warn('[TrackersContext] deleteTracker remote failed:', e));
  }, []);

  return (
    <TrackersContext.Provider
      value={{ trackers, loading, error, addTracker, updateTracker, removeTracker, reload }}
    >
      {children}
    </TrackersContext.Provider>
  );
}

export function useTrackers(): TrackersContextValue {
  const ctx = useContext(TrackersContext);
  if (!ctx) throw new Error('useTrackers must be used inside TrackersProvider');
  return ctx;
}
