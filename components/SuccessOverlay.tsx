import { FontSize, Palette } from '@/constants/Theme';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

interface Props {
  visible: boolean;
  // Transient milestone badge (25 / 50 / 75). Auto-dismisses after ~2s.
  milestone?: 25 | 50 | 75 | null;
  onMilestoneDismiss?: () => void;
}

export default function SuccessOverlay({ visible, milestone, onMilestoneDismiss }: Props) {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.4);
  const mOpacity = useSharedValue(0);
  const mScale = useSharedValue(0.6);

  // 100% overlay
  useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, { duration: 350 });
      scale.value = withDelay(100, withSpring(1, { damping: 12, stiffness: 150 }));
    } else {
      opacity.value = withTiming(0, { duration: 200 });
      scale.value = withTiming(0.4, { duration: 200 });
    }
  }, [visible]);

  // Milestone badge (25 / 50 / 75)
  useEffect(() => {
    if (!milestone) return;
    mOpacity.value = withTiming(1, { duration: 250 });
    mScale.value = withSpring(1, { damping: 10, stiffness: 220 });
    const timer = setTimeout(() => {
      mOpacity.value = withTiming(0, { duration: 350 });
      mScale.value = withTiming(0.6, { duration: 350 });
      const dismissTimer = setTimeout(() => onMilestoneDismiss?.(), 360);
      return () => clearTimeout(dismissTimer);
    }, 1800);
    return () => clearTimeout(timer);
  }, [milestone]);

  const overlayStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const mBadgeStyle = useAnimatedStyle(() => ({
    opacity: mOpacity.value,
    transform: [{ scale: mScale.value }],
  }));

  if (!visible && !milestone) return null;

  return (
    <>
      {visible && (
        <Animated.View style={[StyleSheet.absoluteFill, styles.overlay, overlayStyle]}>
          <Animated.View style={[styles.circle, iconStyle]}>
            <Ionicons name="checkmark" size={32} color={Palette.bgDeep} />
          </Animated.View>
        </Animated.View>
      )}
      {!!milestone && !visible && (
        <Animated.View style={[styles.milestoneBadge, mBadgeStyle]}>
          <Text style={styles.milestoneText}>{milestone}%</Text>
        </Animated.View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: 'rgba(11,21,18,0.72)',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Palette.gold,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Palette.gold,
    shadowOpacity: 0.7,
    shadowRadius: 16,
    elevation: 8,
  },
  milestoneBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: Palette.emerald500,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    shadowColor: Palette.emerald500,
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 4,
  },
  milestoneText: {
    color: Palette.bgDeep,
    fontSize: FontSize.xs,
    fontWeight: '800',
  },
});
