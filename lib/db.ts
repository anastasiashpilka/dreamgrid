/**
 * lib/db.ts — Локальна база даних SQLite
 *
 * Схема дзеркально відображає Supabase, але додає таблицю `sync_queue` для офлайн-мутацій.
 * Усі читання для UI відбуваються звідси (миттєво, інтернет не потрібен).
 *
 * Таблиці:
 *   vision_boards   — дзеркало vision_boards із supabase
 *   goal_trackers   — дзеркало goal_trackers із supabase
 *   sync_queue      — незавершені мутації для відправки в мережу
 */

import * as SQLite from 'expo-sqlite';

let _db: SQLite.SQLiteDatabase | null = null;

/** Відкрити (або знову використати) підключення до бази даних */
export function getDb(): SQLite.SQLiteDatabase {
  if (!_db) {
    _db = SQLite.openDatabaseSync('dreamgrid.db');
  }
  return _db;
}

// ─── Schema ───────────────────────────────────────────────────────────────────

export async function initDb(): Promise<void> {
  const db = getDb();

  await db.execAsync(`PRAGMA journal_mode = WAL;`);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS vision_boards (
      id          TEXT PRIMARY KEY,
      user_id     TEXT NOT NULL,
      title       TEXT NOT NULL,
      layout      INTEGER NOT NULL DEFAULT 4,
      slots       TEXT NOT NULL DEFAULT '[]',
      category    TEXT NOT NULL DEFAULT 'Personal',
      created_at  TEXT NOT NULL,
      updated_at  TEXT NOT NULL,
      synced_at   TEXT
    );

    CREATE TABLE IF NOT EXISTS goal_trackers (
      id               TEXT PRIMARY KEY,
      user_id          TEXT NOT NULL,
      vision_board_id  TEXT,
      title            TEXT NOT NULL,
      category         TEXT NOT NULL DEFAULT 'Personal',
      type             TEXT NOT NULL DEFAULT 'checklist',
      financial        TEXT,
      checklist        TEXT,
      habit            TEXT,
      units            TEXT,
      notes            TEXT,
      progress         REAL NOT NULL DEFAULT 0,
      completed        INTEGER NOT NULL DEFAULT 0,
      created_at       TEXT NOT NULL,
      updated_at       TEXT NOT NULL,
      synced_at        TEXT
    );

    CREATE TABLE IF NOT EXISTS sync_queue (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      table_name  TEXT NOT NULL,
      operation   TEXT NOT NULL,
      row_id      TEXT NOT NULL,
      payload     TEXT NOT NULL,
      created_at  TEXT NOT NULL,
      attempts    INTEGER NOT NULL DEFAULT 0
    );
  `);
}

// ─── Board helpers ─────────────────────────────────────────────────────────────

export interface LocalBoard {
  id: string;
  user_id: string;
  title: string;
  layout: number;
  slots: string; // JSON рядок
  category: string;
  created_at: string;
  updated_at: string;
  synced_at: string | null;
}

export function getAllBoards(userId: string): LocalBoard[] {
  const db = getDb();
  return db.getAllSync<LocalBoard>(
    `SELECT * FROM vision_boards WHERE user_id = ? ORDER BY created_at DESC`,
    [userId],
  );
}

export function upsertLocalBoard(board: LocalBoard): void {
  const db = getDb();
  db.runSync(
    `INSERT INTO vision_boards
      (id, user_id, title, layout, slots, category, created_at, updated_at, synced_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       title      = excluded.title,
       layout     = excluded.layout,
       slots      = excluded.slots,
       category   = excluded.category,
       updated_at = excluded.updated_at,
       synced_at  = excluded.synced_at`,
    [
      board.id,
      board.user_id,
      board.title,
      board.layout,
      board.slots,
      board.category,
      board.created_at,
      board.updated_at,
      board.synced_at,
    ],
  );
}

export function deleteLocalBoard(id: string): void {
  const db = getDb();
  db.runSync(`DELETE FROM vision_boards WHERE id = ?`, [id]);
}

// ─── Tracker helpers ───────────────────────────────────────────────────────────

export interface LocalTracker {
  id: string;
  user_id: string;
  vision_board_id: string | null;
  title: string;
  category: string;
  type: string;
  financial: string | null;
  checklist: string | null;
  habit: string | null;
  units: string | null;
  notes: string | null;
  progress: number;
  completed: number; // 0 | 1 (виконано)
  created_at: string;
  updated_at: string;
  synced_at: string | null;
}

export function getAllTrackers(userId: string): LocalTracker[] {
  const db = getDb();
  return db.getAllSync<LocalTracker>(
    `SELECT * FROM goal_trackers WHERE user_id = ? ORDER BY created_at DESC`,
    [userId],
  );
}

export function upsertLocalTracker(tracker: LocalTracker): void {
  const db = getDb();
  db.runSync(
    `INSERT INTO goal_trackers
      (id, user_id, vision_board_id, title, category, type,
       financial, checklist, habit, units, notes,
       progress, completed, created_at, updated_at, synced_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       vision_board_id = excluded.vision_board_id,
       title           = excluded.title,
       category        = excluded.category,
       type            = excluded.type,
       financial       = excluded.financial,
       checklist       = excluded.checklist,
       habit           = excluded.habit,
       units           = excluded.units,
       notes           = excluded.notes,
       progress        = excluded.progress,
       completed       = excluded.completed,
       updated_at      = excluded.updated_at,
       synced_at       = excluded.synced_at`,
    [
      tracker.id,
      tracker.user_id,
      tracker.vision_board_id,
      tracker.title,
      tracker.category,
      tracker.type,
      tracker.financial,
      tracker.checklist,
      tracker.habit,
      tracker.units,
      tracker.notes,
      tracker.progress,
      tracker.completed ? 1 : 0,
      tracker.created_at,
      tracker.updated_at,
      tracker.synced_at,
    ],
  );
}

export function deleteLocalTracker(id: string): void {
  const db = getDb();
  db.runSync(`DELETE FROM goal_trackers WHERE id = ?`, [id]);
}

// ─── Sync Queue helpers ────────────────────────────────────────────────────────

export type QueueOperation = 'upsert' | 'delete';

export interface QueueItem {
  id: number;
  table_name: string;
  operation: QueueOperation;
  row_id: string;
  payload: string; // Дані (JSON)
  created_at: string;
  attempts: number;
}

export function enqueueOperation(
  tableName: string,
  operation: QueueOperation,
  rowId: string,
  payload: Record<string, unknown>,
): void {
  const db = getDb();
  // Дедуплікація: якщо є незавершений елемент для того ж рядка, замінюємо його
  db.runSync(
    `DELETE FROM sync_queue WHERE table_name = ? AND row_id = ? AND operation != 'delete'`,
    [tableName, rowId],
  );
  db.runSync(
    `INSERT INTO sync_queue (table_name, operation, row_id, payload, created_at, attempts)
     VALUES (?, ?, ?, ?, ?, 0)`,
    [tableName, operation, rowId, JSON.stringify(payload), new Date().toISOString()],
  );
}

export function getPendingQueue(): QueueItem[] {
  const db = getDb();
  return db.getAllSync<QueueItem>(
    `SELECT * FROM sync_queue ORDER BY created_at ASC`,
    [],
  );
}

export function removeQueueItem(id: number): void {
  const db = getDb();
  db.runSync(`DELETE FROM sync_queue WHERE id = ?`, [id]);
}

export function incrementQueueAttempts(id: number): void {
  const db = getDb();
  db.runSync(`UPDATE sync_queue SET attempts = attempts + 1 WHERE id = ?`, [id]);
}
