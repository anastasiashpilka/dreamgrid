/**
 * services/syncService.ts — Двигун синхронізації (Offline-First)
 *
 * Стратегія:
 *   ЧИТАННЯ → завжди з SQLite (миттєво, безпечно для офлайну)
 *   ЗАПИС   → спочатку в SQLite (оптимістично) → черга → відправка в Supabase, коли є мережа
 *   ІНІЦІАЛІЗАЦІЯ → при запуску, завантажити з Supabase → перезаписати кеш SQLite (сервер головний)
 *
 * Вирішення конфліктів (Last-Writer-Wins за датою updated_at):
 *   При очищенні черги порівнюємо updated_at локальних даних із тим, що зараз у Supabase.
 *   Якщо в Supabase новіший updated_at — віддалена версія витісняє локальну чергу (пропускаємо і видаляємо з черги).
 *   Якщо локальна версія новіша (або рядка немає на сервері) — перемагає локальний запис.
 *
 *   Це означає, що при редагуванні одного поля з різних пристроїв переможе останнє збереження.
 */

import {
  deleteLocalBoard,
  deleteLocalTracker,
  enqueueOperation,
  getAllBoards,
  getAllTrackers,
  getPendingQueue,
  incrementQueueAttempts,
  initDb,
  LocalBoard,
  LocalTracker,
  removeQueueItem,
  upsertLocalBoard,
  upsertLocalTracker,
} from '@/lib/db';
import { deleteBoard, deleteTracker, fetchBoards, fetchTrackers, supabase, upsertBoard, upsertTracker } from '@/lib/supabase';
import { Category, GoalTracker, SlotCount, TrackerType, VisionBoard } from '@/lib/types';
import * as Network from 'expo-network';

// ─── Type mappers ─────────────────────────────────────────────────────────────

function rowToBoard(row: Record<string, unknown>): VisionBoard {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    title: row.title as string,
    layout: (row.layout as number) as SlotCount,
    slots: typeof row.slots === 'string' ? JSON.parse(row.slots) : (row.slots as VisionBoard['slots']),
    category: row.category as Category,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function boardToRow(board: VisionBoard): LocalBoard {
  return {
    id: board.id,
    user_id: board.userId,
    title: board.title,
    layout: board.layout,
    slots: JSON.stringify(board.slots),
    category: board.category,
    created_at: board.createdAt,
    updated_at: board.updatedAt,
    synced_at: null,
  };
}

function rowToTracker(row: Record<string, unknown>): GoalTracker {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    visionBoardId: (row.vision_board_id as string | null) ?? undefined,
    title: row.title as string,
    category: row.category as Category,
    type: row.type as TrackerType,
    financial: row.financial
      ? typeof row.financial === 'string'
        ? JSON.parse(row.financial)
        : row.financial
      : undefined,
    checklist: row.checklist
      ? typeof row.checklist === 'string'
        ? JSON.parse(row.checklist)
        : row.checklist
      : undefined,
    habit: row.habit
      ? typeof row.habit === 'string'
        ? JSON.parse(row.habit)
        : row.habit
      : undefined,
    units: row.units
      ? typeof row.units === 'string'
        ? JSON.parse(row.units)
        : row.units
      : undefined,
    notes: (row.notes as string | null) ?? undefined,
    progress: (row.progress as number) ?? 0,
    completed: Boolean(row.completed),
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function trackerToRow(tracker: GoalTracker): LocalTracker {
  return {
    id: tracker.id,
    user_id: tracker.userId,
    vision_board_id: tracker.visionBoardId ?? null,
    title: tracker.title,
    category: tracker.category,
    type: tracker.type,
    financial: tracker.financial ? JSON.stringify(tracker.financial) : null,
    checklist: tracker.checklist ? JSON.stringify(tracker.checklist) : null,
    habit: tracker.habit ? JSON.stringify(tracker.habit) : null,
    units: tracker.units ? JSON.stringify(tracker.units) : null,
    notes: tracker.notes ?? null,
    progress: tracker.progress,
    completed: tracker.completed ? 1 : 0,
    created_at: tracker.createdAt,
    updated_at: tracker.updatedAt,
    synced_at: null,
  };
}

function localBoardToVisionBoard(row: LocalBoard): VisionBoard {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    layout: row.layout as SlotCount,
    slots: JSON.parse(row.slots),
    category: row.category as Category,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function localTrackerToGoalTracker(row: LocalTracker): GoalTracker {
  return {
    id: row.id,
    userId: row.user_id,
    visionBoardId: row.vision_board_id ?? undefined,
    title: row.title,
    category: row.category as Category,
    type: row.type as TrackerType,
    financial: row.financial ? JSON.parse(row.financial) : undefined,
    checklist: row.checklist ? JSON.parse(row.checklist) : undefined,
    habit: row.habit ? JSON.parse(row.habit) : undefined,
    units: row.units ? JSON.parse(row.units) : undefined,
    notes: row.notes ?? undefined,
    progress: row.progress,
    completed: Boolean(row.completed),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ─── Connectivity ─────────────────────────────────────────────────────────────

async function isOnline(): Promise<boolean> {
  try {
    const state = await Network.getNetworkStateAsync();
    return state.isConnected === true && state.isInternetReachable === true;
  } catch {
    return false;
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/** Має бути викликано один раз при запуску (після авторизації). */
export async function initSync(): Promise<void> {
  await initDb();
}

/**
 * Початкове завантаження SQLite із Supabase при запуску.
 * Працює тільки онлайн; якщо офлайн — нічого не робить (SQLite вже має дані).
 */
export async function seedFromSupabase(userId: string): Promise<void> {
  if (!(await isOnline())) return;

  const [remoteBoards, remoteTrackers] = await Promise.all([
    fetchBoards(userId),
    fetchTrackers(userId),
  ]);

  const now = new Date().toISOString();

  for (const row of remoteBoards) {
    upsertLocalBoard({
      id: row.id,
      user_id: row.user_id,
      title: row.title,
      layout: row.layout,
      slots: typeof row.slots === 'string' ? row.slots : JSON.stringify(row.slots),
      category: row.category,
      created_at: row.created_at,
      updated_at: row.updated_at,
      synced_at: now,
    });
  }

  for (const row of remoteTrackers) {
    upsertLocalTracker({
      id: row.id,
      user_id: row.user_id,
      vision_board_id: row.vision_board_id ?? null,
      title: row.title,
      category: row.category,
      type: row.type,
      financial: row.financial ? JSON.stringify(row.financial) : null,
      checklist: row.checklist ? JSON.stringify(row.checklist) : null,
      habit: row.habit ? JSON.stringify(row.habit) : null,
      units: row.units ? JSON.stringify(row.units) : null,
      notes: row.notes ?? null,
      progress: row.progress ?? 0,
      completed: row.completed ? 1 : 0,
      created_at: row.created_at,
      updated_at: row.updated_at,
      synced_at: now,
    });
  }
}

// ─── Read ─────────────────────────────────────────────────────────────────────

export function getLocalBoards(userId: string): VisionBoard[] {
  return getAllBoards(userId).map(localBoardToVisionBoard);
}

export function getLocalTrackers(userId: string): GoalTracker[] {
  return getAllTrackers(userId).map(localTrackerToGoalTracker);
}

// ─── Запис (оптимістично: спочатку SQLite → черга → Supabase) ─────────────────────

export function saveBoard(board: VisionBoard): void {
  const row = boardToRow(board);
  upsertLocalBoard(row);
  enqueueOperation('vision_boards', 'upsert', board.id, {
    id: board.id,
    user_id: board.userId,
    title: board.title,
    layout: board.layout,
    slots: board.slots,
    category: board.category,
    created_at: board.createdAt,
    updated_at: board.updatedAt,
  });
}

export function removeBoard(id: string, userId: string): void {
  deleteLocalBoard(id);
  enqueueOperation('vision_boards', 'delete', id, { id, user_id: userId });
}

export function saveTracker(tracker: GoalTracker): void {
  const row = trackerToRow(tracker);
  upsertLocalTracker(row);
  enqueueOperation('goal_trackers', 'upsert', tracker.id, {
    id: tracker.id,
    user_id: tracker.userId,
    vision_board_id: tracker.visionBoardId ?? null,
    title: tracker.title,
    category: tracker.category,
    type: tracker.type,
    financial: tracker.financial ?? null,
    checklist: tracker.checklist ?? null,
    habit: tracker.habit ?? null,
    units: tracker.units ?? null,
    notes: tracker.notes ?? null,
    progress: tracker.progress,
    completed: tracker.completed,
    created_at: tracker.createdAt,
    updated_at: tracker.updatedAt,
  });
}

export function removeTracker(id: string, userId: string): void {
  deleteLocalTracker(id);
  enqueueOperation('goal_trackers', 'delete', id, { id, user_id: userId });
}

// ─── Очищення черги (відправка в Supabase) ────────────────────────────────────

const MAX_ATTEMPTS = 5;

export async function flushSyncQueue(): Promise<void> {
  if (!(await isOnline())) return;

  const queue = getPendingQueue();
  if (!queue.length) return;

  for (const item of queue) {
    if (item.attempts >= MAX_ATTEMPTS) {
      removeQueueItem(item.id);
      continue;
    }

    try {
      const payload = JSON.parse(item.payload) as Record<string, unknown>;

      if (item.table_name === 'vision_boards') {
        if (item.operation === 'delete') {
          await deleteBoard(item.row_id);
        } else {
          // LWW conflict check
          const { data: remote } = await supabase
            .from('vision_boards')
            .select('updated_at')
            .eq('id', item.row_id)
            .maybeSingle();

          if (remote && remote.updated_at > (payload.updated_at as string)) {
            // Сервер новіший — ігноруємо нашу чергу, оновлюємо локальний кеш
            const { data: freshRow } = await supabase
              .from('vision_boards')
              .select('*')
              .eq('id', item.row_id)
              .single();
            if (freshRow) upsertLocalBoard({ ...freshRow, synced_at: new Date().toISOString() } as LocalBoard);
          } else {
            await upsertBoard(payload);
          }
        }
      } else if (item.table_name === 'goal_trackers') {
        if (item.operation === 'delete') {
          await deleteTracker(item.row_id);
        } else {
          const { data: remote } = await supabase
            .from('goal_trackers')
            .select('updated_at')
            .eq('id', item.row_id)
            .maybeSingle();

          if (remote && remote.updated_at > (payload.updated_at as string)) {
            const { data: freshRow } = await supabase
              .from('goal_trackers')
              .select('*')
              .eq('id', item.row_id)
              .single();
            if (freshRow) upsertLocalTracker({ ...freshRow, synced_at: new Date().toISOString() } as LocalTracker);
          } else {
            await upsertTracker(payload);
          }
        }
      }

      removeQueueItem(item.id);
    } catch (err) {
      console.warn('[SyncService] flush error:', err);
      incrementQueueAttempts(item.id);
    }
  }
}
