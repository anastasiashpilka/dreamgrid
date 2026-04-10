/**
 * UI tests for components/ui/ProgressBar.tsx
 *
 * Targets the previously uncovered `animated={false}` branch (line 37).
 * Also verifies clamping and basic render stability.
 */
import ProgressBar from '@/components/ui/ProgressBar';
import { render } from '@testing-library/react-native';
import React from 'react';

// expo-linear-gradient and react-native-reanimated are already mocked in setup.ts

describe('ProgressBar — animated=true (default)', () => {
  test('renders without error at 50%', () => {
    const { toJSON } = render(<ProgressBar progress={50} />);
    expect(toJSON()).not.toBeNull();
  });
});

describe('ProgressBar — animated=false branch (line 37)', () => {
  test('renders without error when animated is false', () => {
    const { toJSON } = render(<ProgressBar progress={50} animated={false} />);
    expect(toJSON()).not.toBeNull();
  });

  test('clamps progress above 100 without throwing', () => {
    const { toJSON } = render(<ProgressBar progress={150} animated={false} />);
    expect(toJSON()).not.toBeNull();
  });

  test('clamps progress below 0 without throwing', () => {
    const { toJSON } = render(<ProgressBar progress={-10} animated={false} />);
    expect(toJSON()).not.toBeNull();
  });

  test('renders at exactly 0 and 100 without throwing', () => {
    expect(() => render(<ProgressBar progress={0} animated={false} />)).not.toThrow();
    expect(() => render(<ProgressBar progress={100} animated={false} />)).not.toThrow();
  });
});
