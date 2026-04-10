/**
 * UI tests for context/AuthContext.tsx
 *
 * AuthContext залежить від Supabase — зовнішньої мережевої системи.
 * Ми мокуємо весь модуль @/lib/supabase так що тести:
 *   - не потребують реального сервера
 *   - детерміновані (однакові при кожному запуску)
 *   - тестують логіку контексту незалежно від Supabase
 *
 * ВАЖЛИВО: jest.mock() хойститься на початок файлу Babel-ом,
 * тому фабрика не може посилатись на змінні з зовнішнього scope.
 * Рішення: використовуємо jest.fn() всередині фабрики,
 * а потім отримуємо посилання через імпорт mocked-модуля.
 */

// ─── Мок Supabase (фабрика без зовнішніх змінних!) ───────────────────────────
jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn(() => Promise.resolve({ data: { session: null } })),
      onAuthStateChange: jest.fn(() => ({
        data: { subscription: { unsubscribe: jest.fn() } },
      })),
      signUp: jest.fn(() => Promise.resolve({ error: null })),
      signInWithPassword: jest.fn(() => Promise.resolve({ error: null })),
      signOut: jest.fn(() => Promise.resolve({})),
      signInWithOtp: jest.fn(() => Promise.resolve({ error: null })),
    },
  },
}));

import { supabase } from '@/lib/supabase';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { act, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

// Зручні аліаси для typed mock-функцій
const mockGetSession = supabase.auth.getSession as jest.Mock;
const mockOnAuthStateChange = supabase.auth.onAuthStateChange as jest.Mock;
const mockSignUp = supabase.auth.signUp as jest.Mock;
const mockSignIn = supabase.auth.signInWithPassword as jest.Mock;

// ─── Helper-компонент ─────────────────────────────────────────────────────────
function AuthInspector() {
  const { session, user, loading } = useAuth();
  return (
    <>
      <Text testID="loading">{String(loading)}</Text>
      <Text testID="session">{session ? 'has-session' : 'no-session'}</Text>
      <Text testID="user">{user ? user.id : 'no-user'}</Text>
    </>
  );
}

function renderWithAuth() {
  return render(
    <AuthProvider>
      <AuthInspector />
    </AuthProvider>,
  );
}

// ─── Скидання моків перед кожним тестом ──────────────────────────────────────
beforeEach(() => {
  jest.clearAllMocks();
  mockGetSession.mockResolvedValue({ data: { session: null } });
  mockOnAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe: jest.fn() } },
  });
});

// ─── Початковий стан ──────────────────────────────────────────────────────────

describe('AuthProvider — початковий стан', () => {
  test('loading = true одразу після монтажу (до вирішення getSession)', () => {
    mockGetSession.mockReturnValue(new Promise(() => {})); // ніколи не вирішується
    renderWithAuth();
    expect(screen.getByTestId('loading').props.children).toBe('true');
  });

  test('loading = false після вирішення getSession', async () => {
    renderWithAuth();
    await waitFor(() => {
      expect(screen.getByTestId('loading').props.children).toBe('false');
    });
  });

  test('session = no-session якщо користувач не увійшов', async () => {
    renderWithAuth();
    await waitFor(() => {
      expect(screen.getByTestId('session').props.children).toBe('no-session');
    });
  });

  test('user = no-user якщо немає сесії', async () => {
    renderWithAuth();
    await waitFor(() => {
      expect(screen.getByTestId('user').props.children).toBe('no-user');
    });
  });
});

// ─── Стан із сесією ───────────────────────────────────────────────────────────

describe('AuthProvider — стан з активною сесією', () => {
  const fakeSession = {
    user: { id: 'user-abc-123', email: 'test@example.com' },
    access_token: 'fake-token',
  } as any;

  beforeEach(() => {
    mockGetSession.mockResolvedValue({ data: { session: fakeSession } });
  });

  test('виставляє user.id з сесії', async () => {
    renderWithAuth();
    await waitFor(() => {
      expect(screen.getByTestId('user').props.children).toBe('user-abc-123');
    });
  });

  test('session = has-session коли getSession повертає сесію', async () => {
    renderWithAuth();
    await waitFor(() => {
      expect(screen.getByTestId('session').props.children).toBe('has-session');
    });
  });
});

// ─── Методи аутентифікації ────────────────────────────────────────────────────

describe('AuthProvider — signUp', () => {
  test('signUp викликає supabase.auth.signUp з email та password', async () => {
    let capturedSignUp!: (e: string, p: string, n: string) => Promise<void>;

    function Consumer() {
      const { signUp } = useAuth();
      capturedSignUp = signUp;
      return null;
    }

    renderWithAuth();
    // Додаємо Consumer окремо щоб отримати функцію
    render(<AuthProvider><Consumer /></AuthProvider>);
    await waitFor(() => expect(capturedSignUp).toBeDefined());

    await act(async () => {
      await capturedSignUp('a@b.com', 'pass123', 'Alice');
    });

    expect(mockSignUp).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'a@b.com', password: 'pass123' }),
    );
  });

  test('signUp кидає помилку якщо Supabase повертає error', async () => {
    mockSignUp.mockResolvedValueOnce({ error: new Error('Email already taken') });
    let capturedSignUp!: (e: string, p: string, n: string) => Promise<void>;

    function Consumer() {
      const { signUp } = useAuth();
      capturedSignUp = signUp;
      return null;
    }

    render(<AuthProvider><Consumer /></AuthProvider>);
    await waitFor(() => expect(capturedSignUp).toBeDefined());

    await expect(
      act(async () => { await capturedSignUp('dup@b.com', 'pass', 'Bob'); }),
    ).rejects.toThrow('Email already taken');
  });
});

describe('AuthProvider — signIn', () => {
  test('signIn викликає signInWithPassword з правильними даними', async () => {
    let capturedSignIn!: (e: string, p: string) => Promise<void>;

    function Consumer() {
      const { signIn } = useAuth();
      capturedSignIn = signIn;
      return null;
    }

    render(<AuthProvider><Consumer /></AuthProvider>);
    await waitFor(() => expect(capturedSignIn).toBeDefined());

    await act(async () => {
      await capturedSignIn('a@b.com', 'pass123');
    });

    expect(mockSignIn).toHaveBeenCalledWith({ email: 'a@b.com', password: 'pass123' });
  });
});

// ─── Lifecycle ────────────────────────────────────────────────────────────────

describe('AuthProvider — lifecycle', () => {
  test('підписується на onAuthStateChange при монтажу', async () => {
    renderWithAuth();
    await waitFor(() => {
      expect(mockOnAuthStateChange).toHaveBeenCalledTimes(1);
    });
  });

  test('відписується від onAuthStateChange при розмонтажі (захист від витоку пам\'яті)', async () => {
    const unsubscribeMock = jest.fn();
    mockOnAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: unsubscribeMock } },
    });

    const { unmount } = renderWithAuth();
    await waitFor(() => expect(mockOnAuthStateChange).toHaveBeenCalled());
    unmount();
    expect(unsubscribeMock).toHaveBeenCalledTimes(1);
  });
});

// ─── Guard ────────────────────────────────────────────────────────────────────

describe('useAuth — поза Provider', () => {
  test('кидає помилку якщо використати поза AuthProvider', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    function BadConsumer() { useAuth(); return null; }
    expect(() => render(<BadConsumer />)).toThrow('useAuth must be used within AuthProvider');
    spy.mockRestore();
  });
});
