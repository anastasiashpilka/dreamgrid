import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://izhooppbhyekwmzawsky.supabase.co';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml6aG9vcHBiaHlla3dtemF3c2t5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE5NTE2ODMsImV4cCI6MjA4NzUyNzY4M30.3nVrNQB6nZ1iXbnGxkCulxI20VDO8goU2o49TbcKeiM';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// ─── Vision Boards ───────────────────────────────────────────────────────────

export async function fetchBoards(userId: string) {
  const { data, error } = await supabase
    .from('vision_boards')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function upsertBoard(board: Record<string, unknown>) {
  const { data, error } = await supabase
    .from('vision_boards')
    .upsert(board)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteBoard(id: string) {
  const { error } = await supabase.from('vision_boards').delete().eq('id', id);
  if (error) throw error;
}

// ─── Goal Trackers ────────────────────────────────────────────────────────────

export async function fetchTrackers(userId: string) {
  const { data, error } = await supabase
    .from('goal_trackers')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function upsertTracker(tracker: Record<string, unknown>) {
  const { data, error } = await supabase
    .from('goal_trackers')
    .upsert(tracker)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteTracker(id: string) {
  const { error } = await supabase.from('goal_trackers').delete().eq('id', id);
  if (error) throw error;
}

// ─── Storage ──────────────────────────────────────────────────────────────────

/** Завантажити локальний файл (URI) у сховище Supabase Storage */
export async function uploadImage(
  userId: string,
  localUri: string,
  fileName: string,
): Promise<string> {
  const response = await fetch(localUri);
  const blob = await response.blob();
  const arrayBuffer = await new Response(blob).arrayBuffer();
  const uint8Array = new Uint8Array(arrayBuffer);

  const path = `${userId}/${fileName}`;
  const { error } = await supabase.storage
    .from('vision-images')
    .upload(path, uint8Array, { contentType: 'image/jpeg', upsert: true });
  if (error) throw error;

  const { data } = supabase.storage.from('vision-images').getPublicUrl(path);
  return data.publicUrl;
}

/** Завантажити зображення за посиланням (URL) у сховище Supabase Storage.
 *  Використовується для збереження зображень від ШІ, поки їхні тимчасові посилання не згасли. */
export async function uploadImageFromUrl(
  userId: string,
  remoteUrl: string,
  fileName: string,
): Promise<string> {
  const response = await fetch(remoteUrl);
  if (!response.ok) throw new Error(`Failed to fetch image: ${response.status}`);
  const arrayBuffer = await response.arrayBuffer();
  const uint8Array = new Uint8Array(arrayBuffer);

  const path = `${userId}/${fileName}`;
  const { error } = await supabase.storage
    .from('vision-images')
    .upload(path, uint8Array, { contentType: 'image/jpeg', upsert: true });
  if (error) throw error;

  const { data } = supabase.storage.from('vision-images').getPublicUrl(path);
  return data.publicUrl;
}
