import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Palette, Radius } from '@/constants/Theme';

interface Props {
  progress: number; // 0-100
  height?: number;
  trackColor?: string;
  gradientColors?: readonly [string, string, ...string[]];
  animated?: boolean;
}

export default function ProgressBar({
  progress,
  height = 8,
  trackColor,
  gradientColors = [Palette.emerald400, Palette.emerald700],
  animated = true,
}: Props) {
  const width = useSharedValue(0);

  useEffect(() => {
    const clamped = Math.min(100, Math.max(0, progress));
    if (animated) {
      width.value = withTiming(clamped, {
        duration: 700,
        easing: Easing.out(Easing.cubic),
      });
    } else {
      width.value = clamped;
    }
  }, [progress]);

  const animStyle = useAnimatedStyle(() => ({
    width: `${width.value}%`,
  }));

  return (
    <View
      style={[
        styles.track,
        {
          height,
          backgroundColor: trackColor ?? 'rgba(16,185,129,0.15)',
          borderRadius: Radius.full,
        },
      ]}
    >
      <Animated.View style={[{ height, borderRadius: Radius.full, overflow: 'hidden' }, animStyle]}>
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { overflow: 'hidden' },
});
