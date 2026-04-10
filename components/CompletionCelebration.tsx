import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Palette, FontSize, Radius, Spacing } from '@/constants/Theme';
import { useTheme } from '@/context/ThemeContext';

const { width, height } = Dimensions.get('window');
const PARTICLE_COUNT = 28;

const CONFETTI_COLORS = [
  Palette.gold,
  Palette.goldLight,
  Palette.emerald400,
  Palette.emerald300,
  '#FFFFFF',
  '#FDE68A',
];

interface ParticleConfig {
  id: number;
  startX: number;
  endX: number;
  duration: number;
  delay: number;
  size: number;
  color: string;
  rotateEnd: number;
  isRect: boolean;
}

function Particle({ config }: { config: ParticleConfig }) {
  const translateY = useSharedValue(-20);
  const translateX = useSharedValue(0);
  const opacity = useSharedValue(0);
  const rotate = useSharedValue(0);

  useEffect(() => {
    translateY.value = withDelay(
      config.delay,
      withTiming(height + 40, { duration: config.duration, easing: Easing.in(Easing.quad) }),
    );
    translateX.value = withDelay(
      config.delay,
      withTiming(config.endX, { duration: config.duration }),
    );
    rotate.value = withDelay(
      config.delay,
      withTiming(config.rotateEnd, { duration: config.duration }),
    );
    opacity.value = withDelay(
      config.delay,
      withSequence(
        withTiming(1, { duration: 120 }),
        withDelay(
          Math.max(0, config.duration * 0.55 - 120),
          withTiming(0, { duration: config.duration * 0.45 }),
        ),
      ),
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { rotate: `${rotate.value}deg` },
    ],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: config.startX,
          top: 0,
          width: config.size,
          height: config.isRect ? config.size * 0.5 : config.size,
          borderRadius: config.isRect ? config.size / 5 : config.size / 2,
          backgroundColor: config.color,
        },
        style,
      ]}
    />
  );
}

function ParticleField() {
  const particles = useMemo<ParticleConfig[]>(
    () =>
      Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
        id: i,
        startX: Math.random() * width,
        endX: (Math.random() - 0.5) * 260,
        duration: 1400 + Math.random() * 900,
        delay: Math.random() * 700,
        size: 7 + Math.random() * 9,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rotateEnd: (Math.random() - 0.5) * 800,
        isRect: Math.random() > 0.5,
      })),
    [],
  );

  return (
    <>
      {particles.map(p => (
        <Particle key={p.id} config={p} />
      ))}
    </>
  );
}

interface Props {
  visible: boolean;
  boardTitle: string;
  onDismiss: () => void;
  onShare?: () => void;
}

export default function CompletionCelebration({ visible, boardTitle, onDismiss, onShare }: Props) {
  const { colors } = useTheme();
  const [particleKey, setParticleKey] = useState(0);
  const prevVisible = useRef(false);

  const scale = useSharedValue(0.75);
  const backdropOpacity = useSharedValue(0);
  const trophyScale = useSharedValue(0);

  useEffect(() => {
    if (visible && !prevVisible.current) {
      setParticleKey(k => k + 1);
    }
    prevVisible.current = visible;

    if (visible) {
      backdropOpacity.value = withTiming(1, { duration: 280 });
      scale.value = withSpring(1, { damping: 14, stiffness: 110 });
      trophyScale.value = withDelay(180, withSpring(1, { damping: 9, stiffness: 130 }));
    } else {
      backdropOpacity.value = withTiming(0, { duration: 200 });
      scale.value = withTiming(0.88, { duration: 200 });
      trophyScale.value = withTiming(0, { duration: 150 });
    }
  }, [visible]);

  const overlayStyle = useAnimatedStyle(() => ({ opacity: backdropOpacity.value }));
  const cardStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const trophyStyle = useAnimatedStyle(() => ({ transform: [{ scale: trophyScale.value }] }));

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, overlayStyle]}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none" key={particleKey}>
          {particleKey > 0 && <ParticleField />}
        </View>

        <Animated.View style={[styles.card, { backgroundColor: colors.card }, cardStyle]}>
          <Animated.View style={trophyStyle}>
            <LinearGradient
              colors={[Palette.goldLight, Palette.gold, Palette.goldDark]}
              style={styles.trophyGradient}
            >
              <Ionicons name="trophy" size={44} color={Palette.bgDeep} />
            </LinearGradient>
          </Animated.View>

          <Text style={styles.headline}>Vision Complete!</Text>
          <Text style={[styles.boardName, { color: colors.text }]} numberOfLines={2}>
            {boardTitle}
          </Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>
            Every goal achieved. You built this.
          </Text>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.btnStack}>
            {onShare && (
              <TouchableOpacity style={styles.shareBtn} onPress={onShare} activeOpacity={0.85}>
                <LinearGradient
                  colors={[Palette.goldLight, Palette.goldDark]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.shareBtnInner}
                >
                  <Ionicons name="logo-instagram" size={18} color={Palette.bgDeep} />
                  <Text style={styles.shareBtnText}>Share to IG Stories</Text>
                </LinearGradient>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.dismissBtn, { borderColor: colors.border }]}
              onPress={onDismiss}
              activeOpacity={0.8}
            >
              <Text style={[styles.dismissText, { color: colors.textMuted }]}>Continue</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: 'rgba(11,21,18,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  card: {
    width: width * 0.84,
    borderRadius: Radius.xxl,
    padding: Spacing.xxl,
    alignItems: 'center',
    gap: Spacing.md,
    shadowColor: Palette.gold,
    shadowOpacity: 0.35,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 8 },
    elevation: 20,
  },
  trophyGradient: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  headline: {
    fontSize: FontSize.xxl,
    fontWeight: '800',
    color: Palette.gold,
    textAlign: 'center',
  },
  boardName: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    textAlign: 'center',
  },
  sub: {
    fontSize: FontSize.sm,
    textAlign: 'center',
    lineHeight: 20,
  },
  divider: {
    height: 1,
    width: '100%',
    marginVertical: Spacing.xs,
  },
  btnStack: {
    width: '100%',
    gap: Spacing.sm,
  },
  shareBtn: {
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  shareBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: Radius.lg,
  },
  shareBtnText: {
    fontSize: FontSize.base,
    fontWeight: '700',
    color: Palette.bgDeep,
  },
  dismissBtn: {
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  dismissText: {
    fontSize: FontSize.base,
    fontWeight: '600',
  },
});
