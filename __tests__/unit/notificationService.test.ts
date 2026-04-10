/**
 * Unit tests for services/notificationService.ts
 *
 * Тестується async-сервіс із залежностями expo-notifications та AsyncStorage.
 * Обидва замокані (AsyncStorage — у setup.ts, expo-notifications — нижче).
 *
 * Цей файл показує шаблон тестування "сервісного шару":
 *   - мокуємо зовнішні системи (нотифікації, сховище)
 *   - перевіряємо що сервіс викликає правильні методи з правильними даними
 *   - перевіряємо логіку дозволів (granted / denied)
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Мок expo-notifications ───────────────────────────────────────────────────
// setup.ts вже мокує деякі методи, але notificationService потребує більше.
// jest.mock у scope цього файлу перекриває глобальний мок з setup.ts для цього файлу.
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
  requestPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
  scheduleNotificationAsync: jest.fn(() => Promise.resolve('mock-notification-id')),
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve()),
  AndroidImportance: { HIGH: 4 },
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
}));

import * as Notifications from 'expo-notifications';
import {
  cancelDailyReminder,
  getDailyReminderEnabled,
  notifyTrackerComplete,
  scheduleDailyReminder,
} from '@/services/notificationService';

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  // За замовчуванням дозволи надані
  (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' });
  (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' });
  (Notifications.scheduleNotificationAsync as jest.Mock).mockResolvedValue('mock-notification-id');
});

// ─── getDailyReminderEnabled ──────────────────────────────────────────────────

describe('getDailyReminderEnabled', () => {
  test('повертає false коли AsyncStorage порожній', async () => {
    const result = await getDailyReminderEnabled();
    expect(result).toBe(false);
  });

  test('повертає true коли значення "true" збережено', async () => {
    await AsyncStorage.setItem('@dreamgrid:daily_reminder', 'true');
    expect(await getDailyReminderEnabled()).toBe(true);
  });

  test('повертає false коли значення "false" збережено', async () => {
    await AsyncStorage.setItem('@dreamgrid:daily_reminder', 'false');
    expect(await getDailyReminderEnabled()).toBe(false);
  });
});

// ─── notifyTrackerComplete ────────────────────────────────────────────────────

describe('notifyTrackerComplete', () => {
  test('викликає scheduleNotificationAsync з правильним заголовком', async () => {
    await notifyTrackerComplete('Save for vacation');
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({ title: '🏆 Goal Achieved!' }),
      }),
    );
  });

  test('включає назву трекера у тіло повідомлення', async () => {
    await notifyTrackerComplete('Learn Spanish');
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({
          body: expect.stringContaining('Learn Spanish'),
        }),
      }),
    );
  });

  test('НЕ надсилає повідомлення якщо дозвіл відхилено', async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'denied' });
    (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'denied' });
    await notifyTrackerComplete('Any goal');
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});

// ─── scheduleDailyReminder ────────────────────────────────────────────────────

describe('scheduleDailyReminder', () => {
  test('зберігає стан увімкнення в AsyncStorage', async () => {
    await scheduleDailyReminder(9, 0);
    const val = await AsyncStorage.getItem('@dreamgrid:daily_reminder');
    expect(val).toBe('true');
  });

  test('зберігає ID нотифікації в AsyncStorage', async () => {
    await scheduleDailyReminder(9, 0);
    const id = await AsyncStorage.getItem('@dreamgrid:daily_reminder_id');
    expect(id).toBe('mock-notification-id');
  });

  test('викликає scheduleNotificationAsync з daily тригером', async () => {
    await scheduleDailyReminder(8, 30);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        trigger: expect.objectContaining({ type: 'daily', hour: 8, minute: 30 }),
      }),
    );
  });

  test('НЕ планує якщо дозвіл відхилено', async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'denied' });
    (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'denied' });
    await scheduleDailyReminder();
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});

// ─── cancelDailyReminder ─────────────────────────────────────────────────────

describe('cancelDailyReminder', () => {
  test('скасовує існуюче нотифікаційне ID та очищає AsyncStorage', async () => {
    await AsyncStorage.setItem('@dreamgrid:daily_reminder_id', 'existing-id-123');
    await cancelDailyReminder();
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('existing-id-123');
    const id = await AsyncStorage.getItem('@dreamgrid:daily_reminder_id');
    expect(id).toBeNull();
  });

  test('встановлює daily_reminder = "false" після скасування', async () => {
    await cancelDailyReminder();
    const val = await AsyncStorage.getItem('@dreamgrid:daily_reminder');
    expect(val).toBe('false');
  });

  test('не викликає cancel якщо немає збереженого ID', async () => {
    await cancelDailyReminder(); // AsyncStorage порожній після beforeEach
    expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
  });
});
