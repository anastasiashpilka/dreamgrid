import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const DAILY_REMINDER_KEY = '@dreamgrid:daily_reminder';
const DAILY_REMINDER_ID_KEY = '@dreamgrid:daily_reminder_id';

// Показувати сповіщення, коли додаток у фокусі (відкритий)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function setupNotificationChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('dreamgrid', {
      name: 'DreamGrid',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#10B981',
      sound: 'default',
    });
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  await setupNotificationChannel();
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/**
 * Миттєве сповіщення, коли трекер досягає 100%.
 */
export async function notifyTrackerComplete(trackerTitle: string): Promise<void> {
  const granted = await requestNotificationPermissions();
  if (!granted) return;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '🏆 Goal Achieved!',
      body: `You completed "${trackerTitle}" — incredible work! Keep going.`,
      sound: 'default',
      data: { type: 'tracker_complete' },
    },
    trigger: null, // негайно
  });
}

/**
 * Миттєве сповіщення, коли користувач вмикає щоденні нагадування.
 * Дозволяє одразу побачити роботу нотифікацій (наприклад, для викладача).
 */
export async function notifyReminderEnabled(): Promise<void> {
  const granted = await requestNotificationPermissions();
  if (!granted) return;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Reminders are on ✨',
      body: 'Every morning at 9:00 AM we\'ll check in on your goals. Small daily actions lead to big dreams.',
      sound: 'default',
      data: { type: 'reminder_enabled' },
    },
    trigger: null,
  });
}

/**
 * Запланувати щоденне нагадування (повторюване).
 * За замовчуванням: 09:00 щоранку.
 */
export async function scheduleDailyReminder(hour = 9, minute = 0): Promise<void> {
  const granted = await requestNotificationPermissions();
  if (!granted) return;

  // Спершу скасовуємо будь-яке існуюче нагадування
  await cancelDailyReminder();

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'How are your goals coming along? 🌱',
      body: 'Take a moment to log today\'s progress — every step counts.',
      sound: 'default',
      data: { type: 'daily_reminder' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });

  await AsyncStorage.setItem(DAILY_REMINDER_ID_KEY, id);
  await AsyncStorage.setItem(DAILY_REMINDER_KEY, 'true');
}

export async function cancelDailyReminder(): Promise<void> {
  const id = await AsyncStorage.getItem(DAILY_REMINDER_ID_KEY);
  if (id) {
    await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
    await AsyncStorage.removeItem(DAILY_REMINDER_ID_KEY);
  }
  await AsyncStorage.setItem(DAILY_REMINDER_KEY, 'false');
}

export async function getDailyReminderEnabled(): Promise<boolean> {
  const val = await AsyncStorage.getItem(DAILY_REMINDER_KEY);
  return val === 'true';
}
