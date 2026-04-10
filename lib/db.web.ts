/**
 * lib/db.web.ts — Web stub for SQLite layer.
 *
 * expo-sqlite requires native APIs not available on web. On web, skip local
 * persistence and let the Supabase sync handle all data directly.
 */

export interface LocalBoard {
  id: string;
  user_id: string;
  title: string;
  layout: number;
  slots: string;
  category: string;
  created_at: string;
  updated_at: string;
  synced_at: string | null;
}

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
  completed: number;
  created_at: string;
  updated_at: string;
  synced_at: string | null;
}

export type QueueOperation = 'upsert' | 'delete';

export interface QueueItem {
  id: number;
  table_name: string;
  operation: QueueOperation;
  row_id: string;
  payload: string;
  created_at: string;
  attempts: number;
}

export function getDb(): never {
  throw new Error('SQLite is not available on web');
}

export async function initDb(): Promise<void> {
  // no-op on web
}

export function getAllBoards(_userId: string): LocalBoard[] {
  return [];
}

export function upsertLocalBoard(_board: LocalBoard): void {
  // no-op on web
}

export function deleteLocalBoard(_id: string): void {
  // no-op on web
}

export function getAllTrackers(_userId: string): LocalTracker[] {
  return [];
}

export function upsertLocalTracker(_tracker: LocalTracker): void {
  // no-op on web
}

export function deleteLocalTracker(_id: string): void {
  // no-op on web
}

export function enqueueOperation(
  _tableName: string,
  _operation: QueueOperation,
  _rowId: string,
  _payload: Record<string, unknown>,
): void {
  // no-op on web
}

export function getPendingQueue(): QueueItem[] {
  return [];
}

export function removeQueueItem(_id: number): void {
  // no-op on web
}

export function incrementQueueAttempts(_id: number): void {
  // no-op on web
}
