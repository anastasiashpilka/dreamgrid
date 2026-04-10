/**
 * context/VisionsContext.tsx — Робота з дошками (SQLite спочатку, Supabase синхронізація)
 *
 * Порядок завантаження:
 *   1. Монтування → негайне читання з SQLite (інтерфейс миттєвий)
 *   2. Якщо онлайн → завантаження з Supabase у фоні, злиття з SQLite + станом
 *   3. Усі зміни → спочатку SQLite (оптимістично) → черга → відправка в Supabase
 *   4. Помилки Supabase НІКОЛИ не видаляють існуючі дані — лише тихий лог
 */

import { useAuth } from '@/context/AuthContext';
import {
  deleteLocalBoard,
  getAllBoards,
  LocalBoard,
  upsertLocalBoard,
} from '@/lib/db';
import { deleteBoard, fetchBoards, upsertBoard } from '@/lib/supabase';
import { Category, SlotCount, VisionBoard } from '@/lib/types';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

// ─── Type helpers ─────────────────────────────────────────────────────────────

function localToBoard(row: LocalBoard): VisionBoard {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    layout: row.layout as SlotCount,
    slots: (() => { try { return JSON.parse(row.slots); } catch { return []; } })(),
    category: row.category as Category,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function remoteToLocal(r: Record<string, unknown>): LocalBoard {
  const slots = r.slots;
  return {
    id: r.id as string,
    user_id: r.user_id as string,
    title: r.title as string,
    layout: (r.layout as number) ?? 4,
    slots: typeof slots === 'string' ? slots : JSON.stringify(slots ?? []),
    category: (r.category as string) ?? 'Personal',
    created_at: r.created_at as string,
    updated_at: r.updated_at as string,
    synced_at: new Date().toISOString(),
  };
}

function boardToLocal(board: VisionBoard): LocalBoard {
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

function newBoard(userId: string, layout: SlotCount, category: Category, title = 'My Vision'): VisionBoard {
  const now = new Date().toISOString();
  return {
    id: Date.now().toString(),
    userId,
    title,
    layout,
    slots: [],
    category,
    createdAt: now,
    updatedAt: now,
  };
}

// ─── Context ──────────────────────────────────────────────────────────────────

interface VisionsContextValue {
  boards: VisionBoard[];
  loading: boolean;
  isOffline: boolean;
  error: string | null;
  addBoard: (layout: SlotCount, category: Category, title?: string) => Promise<string>;
  updateBoard: (board: VisionBoard) => Promise<void>;
  removeBoard: (id: string) => Promise<void>;
  reload: () => Promise<void>;
}

const VisionsContext = createContext<VisionsContextValue | null>(null);

export function VisionsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [boards, setBoards] = useState<VisionBoard[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const syncedRef = useRef(false);

  // ── Крок 1: Негайне читання з SQLite при монтажу ───────────────────────────────
  const loadFromLocal = useCallback(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const rows = getAllBoards(user.id);
      setBoards(rows.map(localToBoard));
    } catch (e) {
      console.warn('[VisionsContext] SQLite read failed, will wait for remote:', e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // ── Крок 2: Синхронізація з Supabase у фоновому режимі ─────────────────────────
  const syncFromRemote = useCallback(async () => {
    if (!user || syncedRef.current) return;
    try {
      const raw = await fetchBoards(user.id);
      if (!raw?.length) return; // no remote data — keep local
      const now = new Date().toISOString();
      const synced: VisionBoard[] = raw.map(r => {
        const local = remoteToLocal(r);
        upsertLocalBoard(local);
        return localToBoard(local);
      });
      // Об'єднання: сервер є джерелом істини для рядків, що там існують,
      // але залишаємо будь-які локальні рядки, які ще не синхронізувалися.
      setBoards(prev => {
        const remoteIds = new Set(synced.map(b => b.id));
        const localOnly = prev.filter(b => !remoteIds.has(b.id));
        return [...synced, ...localOnly];
      });
      syncedRef.current = true;
      setIsOffline(false);
    } catch (e: unknown) {
      // Помилка мережі або Supabase — залишаємо локальні дані
      setIsOffline(true);
      console.warn('[VisionsContext] remote sync skipped:', (e as Error).message);
    }
  }, [user]);

  useEffect(() => {
    syncedRef.current = false;
    loadFromLocal();
  }, [loadFromLocal]);

  useEffect(() => {
    if (!loading) syncFromRemote();
  }, [loading, syncFromRemote]);

  // Ручне оновлення (pull-to-refresh) ────────────────────────────────────────
  const reload = useCallback(async () => {
    syncedRef.current = false;
    loadFromLocal();
    await syncFromRemote();
  }, [loadFromLocal, syncFromRemote]);

  // Мутації (оптимістично: спочатку локально, потім віддалено) ─────────────────────────

  const addBoard = useCallback(
    async (layout: SlotCount, category: Category, title?: string): Promise<string> => {
      if (!user) return '';
      const board = newBoard(user.id, layout, category, title);
      // 1. Write to SQLite
      upsertLocalBoard(boardToLocal(board));
      // 2. Optimistic UI
      setBoards(prev => [board, ...prev]);
      // 3. Відправка в Supabase 
      upsertBoard({
        id: board.id,
        user_id: user.id,
        title: board.title,
        layout: board.layout,
        slots: board.slots,
        category: board.category,
      }).catch(e => console.warn('[VisionsContext] upsertBoard failed:', e));
      return board.id;
    },
    [user],
  );

  const updateBoard = useCallback(async (board: VisionBoard) => {
    const updated = { ...board, updatedAt: new Date().toISOString() };
    // 1. SQLite
    upsertLocalBoard(boardToLocal(updated));
    // 2. Optimistic UI
    setBoards(prev => prev.map(b => (b.id === updated.id ? updated : b)));
    // 3. Supabase
    upsertBoard({
      id: updated.id,
      user_id: updated.userId,
      title: updated.title,
      layout: updated.layout,
      slots: updated.slots,
      category: updated.category,
    }).catch(e => console.warn('[VisionsContext] updateBoard remote failed:', e));
  }, []);

  const removeBoard = useCallback(async (id: string) => {
    // 1. SQLite
    deleteLocalBoard(id);
    // 2. Optimistic UI
    setBoards(prev => prev.filter(b => b.id !== id));
    // 3. Supabase
    deleteBoard(id).catch(e => console.warn('[VisionsContext] deleteBoard remote failed:', e));
  }, []);

  return (
    <VisionsContext.Provider
      value={{ boards, loading, isOffline, error, addBoard, updateBoard, removeBoard, reload }}
    >
      {children}
    </VisionsContext.Provider>
  );
}

export function useVisions(): VisionsContextValue {
  const ctx = useContext(VisionsContext);
  if (!ctx) throw new Error('useVisions must be used inside VisionsProvider');
  return ctx;
}
