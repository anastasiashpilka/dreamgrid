/**
 * Unit tests for lib/navigationStore.ts
 *
 * navigationStore — це модуль-level singleton стан.
 * Ідеальний об'єкт для unit-тестування: нуль залежностей,
 * чисті функції, детерміновані результати.
 */
import {
  consumePendingTrackerFilter,
  setPendingTrackerFilter,
} from '@/lib/navigationStore';

// afterEach скидає стан між тестами, бо модуль — singleton
afterEach(() => {
  consumePendingTrackerFilter(); // consume → скидає до null
});

describe('navigationStore — початковий стан', () => {
  test('consumePendingTrackerFilter повертає null коли нічого не встановлено', () => {
    expect(consumePendingTrackerFilter()).toBeNull();
  });
});

describe('navigationStore — set → consume', () => {
  test('встановлений фільтр повертається після consume', () => {
    setPendingTrackerFilter('Career');
    expect(consumePendingTrackerFilter()).toBe('Career');
  });

  test('після consume значення скидається до null', () => {
    setPendingTrackerFilter('Health');
    consumePendingTrackerFilter(); // першй виклик забирає значення
    expect(consumePendingTrackerFilter()).toBeNull(); // другий вже null
  });

  test('другий set перезаписує перший (одноразовий буфер)', () => {
    setPendingTrackerFilter('Career');
    setPendingTrackerFilter('Wealth'); // перезаписує
    expect(consumePendingTrackerFilter()).toBe('Wealth');
  });

  test('всі категорії зберігаються коректно', () => {
    const categories = ['Career', 'Health', 'Wealth', 'Social', 'Personal'] as const;
    for (const cat of categories) {
      setPendingTrackerFilter(cat);
      expect(consumePendingTrackerFilter()).toBe(cat);
    }
  });
});
