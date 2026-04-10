import { useEffect } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';

import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { VisionsProvider } from '@/context/VisionsContext';
import { TrackersProvider } from '@/context/TrackersContext';
import { initSync, seedFromSupabase, flushSyncQueue } from '@/services/syncService';
import { requestNotificationPermissions } from '@/services/notificationService';

SplashScreen.preventAutoHideAsync();

function NavigationGuard({ children }: { children: React.ReactNode }) {
  const { session, loading, user } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  // ── Boot sync engine ──────────────────────────────────────────────────────
  useEffect(() => {
    initSync().catch(console.error);
  }, []);

  // ── Request notification permissions once authenticated ───────────────────
  useEffect(() => {
    if (!user) return;
    requestNotificationPermissions().catch(console.error);
  }, [user]);

  // ── Seed SQLite from Supabase once authenticated ──────────────────────────
  useEffect(() => {
    if (!user) return;
    seedFromSupabase(user.id).catch(console.error);
  }, [user]);

  // ── Flush queue when app returns to foreground ────────────────────────────
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        flushSyncQueue().catch(console.error);
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (loading) return;
    const inAuth = segments[0] === '(auth)';
    if (!session && !inAuth) {
      router.replace('/(auth)');
    } else if (session && inAuth) {
      router.replace('/(tabs)');
    }
  }, [session, loading, segments]);

  return <>{children}</>;
}

function RootLayout() {
  const [loaded, error] = useFonts({});

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    SplashScreen.hideAsync();
  }, [loaded]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <AuthProvider>
          <VisionsProvider>
            <TrackersProvider>
              <NavigationGuard>
                <Stack screenOptions={{ headerShown: false }}>
                  <Stack.Screen name="(auth)" />
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen
                    name="board/[id]"
                    options={{ animation: 'slide_from_right' }}
                  />
                </Stack>
              </NavigationGuard>
            </TrackersProvider>
          </VisionsProvider>
        </AuthProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

export default RootLayout;
