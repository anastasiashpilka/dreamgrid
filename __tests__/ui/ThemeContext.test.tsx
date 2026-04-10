/**
 * UI tests for context/ThemeContext.tsx
 *
 * Tests that ThemeProvider supplies correct colors and that toggleTheme()
 * switches between dark and light schemes — analogous to the lab's
 * integration tests where multiple units interact together.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { Text, TouchableOpacity } from 'react-native';

// ─── AsyncStorage mock (provided by setup.ts) is already in place ─────────────

// Helper component that exposes theme state as testable text nodes
function ThemeInspector() {
  const { isDark, scheme, colors, toggleTheme } = useTheme();
  return (
    <>
      <Text testID="scheme">{scheme}</Text>
      <Text testID="isDark">{String(isDark)}</Text>
      <Text testID="bg">{colors.bg}</Text>
      <TouchableOpacity testID="toggle" onPress={toggleTheme}>
        <Text>Toggle</Text>
      </TouchableOpacity>
    </>
  );
}

function renderWithTheme() {
  return render(
    <ThemeProvider>
      <ThemeInspector />
    </ThemeProvider>,
  );
}

// ─── Initial state ─────────────────────────────────────────────────────────────

describe('ThemeProvider — initial state', () => {
  test('provides a scheme value of "dark" or "light"', async () => {
    renderWithTheme();
    const scheme = await screen.findByTestId('scheme');
    expect(['dark', 'light']).toContain(scheme.props.children);
  });

  test('isDark matches the reported scheme', async () => {
    renderWithTheme();
    const scheme = await screen.findByTestId('scheme');
    const isDark = await screen.findByTestId('isDark');
    const expectedIsDark = scheme.props.children === 'dark' ? 'true' : 'false';
    expect(isDark.props.children).toBe(expectedIsDark);
  });

  test('provides a non-empty background color string', async () => {
    renderWithTheme();
    const bg = await screen.findByTestId('bg');
    expect(typeof bg.props.children).toBe('string');
    expect(bg.props.children.length).toBeGreaterThan(0);
  });
});

// ─── toggleTheme ───────────────────────────────────────────────────────────────

describe('ThemeProvider — toggleTheme', () => {
  test('switches scheme when toggle is pressed', async () => {
    renderWithTheme();
    const schemeBefore = (await screen.findByTestId('scheme')).props.children;

    await act(async () => {
      fireEvent.press(screen.getByTestId('toggle'));
    });

    const schemeAfter = (await screen.findByTestId('scheme')).props.children;
    expect(schemeAfter).not.toBe(schemeBefore);
  });

  test('pressing toggle twice returns to the original scheme', async () => {
    renderWithTheme();
    const original = (await screen.findByTestId('scheme')).props.children;

    await act(async () => {
      fireEvent.press(screen.getByTestId('toggle'));
    });
    await act(async () => {
      fireEvent.press(screen.getByTestId('toggle'));
    });

    const final = (await screen.findByTestId('scheme')).props.children;
    expect(final).toBe(original);
  });
});

// ─── setScheme ────────────────────────────────────────────────────────────────
// setScheme is lines 47-48 in ThemeContext.tsx — currently uncovered.
// We need a helper component that exposes setScheme buttons.

function ThemeSetSchemeInspector() {
  const { scheme, setScheme } = useTheme();
  return (
    <>
      <Text testID="scheme2">{scheme}</Text>
      <TouchableOpacity testID="set-light" onPress={() => setScheme('light')}>
        <Text>Set Light</Text>
      </TouchableOpacity>
      <TouchableOpacity testID="set-dark" onPress={() => setScheme('dark')}>
        <Text>Set Dark</Text>
      </TouchableOpacity>
      <TouchableOpacity testID="set-system" onPress={() => setScheme('system')}>
        <Text>Set System</Text>
      </TouchableOpacity>
    </>
  );
}

describe('ThemeProvider — setScheme', () => {
  // Clear AsyncStorage before each test so the mount effect doesn't
  // carry over 'light'/'dark' from a previous test and overwrite our call.
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('setScheme("light") changes scheme to light', async () => {
    render(
      <ThemeProvider>
        <ThemeSetSchemeInspector />
      </ThemeProvider>,
    );
    // Let the mount AsyncStorage.getItem effect settle before pressing
    await act(async () => {});
    await act(async () => {
      fireEvent.press(screen.getByTestId('set-light'));
    });
    expect(screen.getByTestId('scheme2').props.children).toBe('light');
  });

  test('setScheme("dark") changes scheme to dark', async () => {
    render(
      <ThemeProvider>
        <ThemeSetSchemeInspector />
      </ThemeProvider>,
    );
    await act(async () => {});
    await act(async () => {
      fireEvent.press(screen.getByTestId('set-dark'));
    });
    expect(screen.getByTestId('scheme2').props.children).toBe('dark');
  });

  test('setScheme("system") does not throw', async () => {
    render(
      <ThemeProvider>
        <ThemeSetSchemeInspector />
      </ThemeProvider>,
    );
    await act(async () => {});
    await expect(
      act(async () => {
        fireEvent.press(screen.getByTestId('set-system'));
      }),
    ).resolves.not.toThrow();
  });
});

// ─── useTheme guard ────────────────────────────────────────────────────────────

describe('useTheme — used outside ThemeProvider', () => {
  test('throws an error when called outside ThemeProvider', () => {
    // Suppress the expected React error boundary output
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    function BadConsumer() {
      useTheme(); // should throw
      return null;
    }
    expect(() => render(<BadConsumer />)).toThrow(
      'useTheme must be used within ThemeProvider',
    );
    consoleSpy.mockRestore();
  });
});
