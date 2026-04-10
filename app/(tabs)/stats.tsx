/* ─────────────────────────────────────────────────────────
 * КАРТКА ФОКУСУ — ПЛАН АНІМАЦІЇ
 *
 *    0ms + delay   картка випливає знизу на 18px, з'являється (почергово за індексом)
 *   80ms           натискання (pressIn) → масштаб 1.0 → 0.97 (плавно)
 *  відпускання     відпускання (pressOut) → масштаб 0.97 → 1.0 (пружина, відскок)
 * ───────────────────────────────────────────────────────── */
const TIMING = {
  entryDuration: 380,   // slide-up fade-in
  entryStagger: 80,   // delay per card index
  pressIn: 80,   // scale compress
};
const SPRING = {
  damping: 14,
  stiffness: 220,
};

import BalanceWheel from '@/components/BalanceWheel';
import TrackerCard from '@/components/TrackerCard';
import ProgressBar from '@/components/ui/ProgressBar';
import WeeklyActivity from '@/components/WeeklyActivity';
import { FontSize, Palette, Radius, Spacing } from '@/constants/Theme';
import { useTheme } from '@/context/ThemeContext';
import { useTrackers } from '@/hooks/useTrackers';
import { useVisions } from '@/hooks/useVisions';
import { calcProgress } from '@/lib/calcProgress';
import { setPendingTrackerFilter } from '@/lib/navigationStore';
import { CATEGORY_COLORS } from '@/lib/presets';
import { Category } from '@/lib/types';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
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
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const CAT_COLORS: Record<Category, string> = {
  Career: '#3B82F6',
  Health: '#EF4444',
  Wealth: Palette.emerald500,
  Social: '#A855F7',
  Personal: Palette.gold,
};

// ── Animated FocusCard ────────────────────────────────────────────────────────
function FocusCard({
  tracker, progress, status, catColor, index, onPress,
}: {
  tracker: { title: string; category: string; type: string };
  progress: number;
  status: 'final' | 'stalled' | 'moving';
  catColor: string;
  index: number;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(18);

  // Почергова анімація появи при монтуванні
  useEffect(() => {
    const delay = index * TIMING.entryStagger;
    opacity.value = withDelay(delay, withTiming(1, { duration: TIMING.entryDuration, easing: Easing.out(Easing.quad) }));
    translateY.value = withDelay(delay, withTiming(0, { duration: TIMING.entryDuration, easing: Easing.out(Easing.quad) }));
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: translateY.value }],
    opacity: opacity.value,
  }));

  const statusConfig = {
    final: { label: 'Final push!', icon: 'rocket-outline' as const, color: colors.emerald },
    stalled: { label: 'Needs update', icon: 'time-outline' as const, color: Palette.gold },
    moving: { label: 'In progress', icon: 'trending-up-outline' as const, color: '#3B82F6' },
  }[status];

  return (
    <Animated.View style={animStyle}>
      <TouchableOpacity
        activeOpacity={1}
        onPressIn={() => { scale.value = withTiming(0.97, { duration: TIMING.pressIn }); }}
        onPressOut={() => { scale.value = withSpring(1, SPRING); }}
        onPress={onPress}
        style={[styles.focusCard, { backgroundColor: colors.card, borderColor: colors.border }]}
      >
        {/* Colored left accent */}
        <View style={[styles.focusAccent, { backgroundColor: catColor }]} />

        <View style={styles.focusBody}>
          {/* Top row */}
          <View style={styles.focusTopRow}>
            <Text style={[styles.focusTitle, { color: colors.text }]} numberOfLines={1}>
              {tracker.title}
            </Text>
            <View style={styles.focusRightRow}>
              <View style={[styles.focusStatusBadge, { backgroundColor: statusConfig.color + '22' }]}>
                <Ionicons name={statusConfig.icon} size={11} color={statusConfig.color} />
                <Text style={[styles.focusStatusText, { color: statusConfig.color }]}>
                  {statusConfig.label}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={14} color={colors.textMuted} />
            </View>
          </View>

          {/* Progress row */}
          <View style={styles.focusProgressRow}>
            <ProgressBar
              progress={progress}
              height={5}
              animated={false}
              gradientColors={[catColor + 'CC', catColor]}
            />
            <Text style={[styles.focusPct, { color: catColor }]}>{Math.round(progress)}%</Text>
          </View>

          {/* Meta */}
          <Text style={[styles.focusMeta, { color: colors.textMuted }]}>
            {tracker.category} · {tracker.type.charAt(0).toUpperCase() + tracker.type.slice(1)}
          </Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function StatsScreen() {
  const { colors } = useTheme();
  const { trackers, updateTracker, removeTracker } = useTrackers();
  const { boards } = useVisions();
  const [selectedCat, setSelectedCat] = useState<Category | null>(null);
  const router = useRouter();

  // ── Зона фокусу: трекери, які потребують найбільшої уваги ──────────────────────────
  const focusTrackers = useMemo(() => {
    const now = new Date();
    const weekStartStr = new Date(now.setDate(now.getDate() - 6)).toISOString().slice(0, 10);

    return trackers
      .filter(t => {
        const p = calcProgress(t);
        return p > 0 && p < 100;
      })
      .map(t => {
        const p = calcProgress(t);
        const stalled = !t.updatedAt || t.updatedAt.slice(0, 10) < weekStartStr;
        const status: 'final' | 'stalled' | 'moving' =
          p >= 75 ? 'final' : stalled ? 'stalled' : 'moving';
        return { tracker: t, progress: p, status };
      })
      .sort((a, b) => {
        const rank = { final: 0, stalled: 1, moving: 2 };
        if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
        return b.progress - a.progress;
      })
      .slice(0, 3);
  }, [trackers]);

  const stats = useMemo(() => {
    const total = trackers.length;
    const achieved = trackers.filter(t => calcProgress(t) >= 100).length;
    const inProgress = trackers.filter(t => { const p = calcProgress(t); return p > 0 && p < 100; }).length;
    const overall = total > 0 ? trackers.reduce((s, t) => s + calcProgress(t), 0) / total : 0;

    const categoryProgress: Partial<Record<Category, { total: number; sum: number }>> = {};
    for (const t of trackers) {
      if (!categoryProgress[t.category]) categoryProgress[t.category] = { total: 0, sum: 0 };
      categoryProgress[t.category]!.total += 1;
      categoryProgress[t.category]!.sum += calcProgress(t);
    }
    const categories: Partial<Record<Category, number>> = {};
    for (const [cat, data] of Object.entries(categoryProgress)) {
      categories[cat as Category] = data.sum / data.total;
    }

    const now = new Date();
    const weekActivity = Array.from({ length: 7 }, (_, i) => {
      const day = new Date(now);
      day.setDate(now.getDate() - (6 - i));
      const dayStr = day.toISOString().slice(0, 10);
      return trackers.some(t => t.updatedAt?.slice(0, 10) === dayStr);
    });

    // Підрахунок активних днів цього тижня
    const activeDaysThisWeek = weekActivity.filter(Boolean).length;

    // Серія (Streak): кількість активних днів поспіль, що закінчуються сьогодні
    let streak = 0;
    for (let i = 6; i >= 0; i--) {
      if (weekActivity[i]) streak++;
      else break;
    }

    // Цілі, за якими були оновлення прогресу цього тижня
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - 6);
    const weekStartStr = weekStart.toISOString().slice(0, 10);
    const movingThisWeek = trackers.filter(
      t => t.updatedAt && t.updatedAt.slice(0, 10) >= weekStartStr && !t.completed
    ).length;

    return { overall, total, achieved, inProgress, categories, weekActivity, streak, activeDaysThisWeek, movingThisWeek };
  }, [trackers]);

  // ── Empty state: no trackers yet ──
  if (trackers.length === 0) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Progress</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>Your momentum lives here</Text>
        </View>
        <View style={styles.emptyContainer}>
          <View style={[styles.emptyIconWrap, { backgroundColor: colors.surface }]}>
            <Ionicons name="trending-up-outline" size={48} color={colors.textMuted} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Ще немає цілей для відстеження</Text>
          <Text style={[styles.emptyBody, { color: colors.textMuted }]}>
            Додайте трекери цілей до комірок вашої дошки візуалізації, щоб побачити свій прогрес тут.
          </Text>
          <View style={[styles.emptyHint, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="arrow-forward-circle" size={16} color={colors.emerald} />
            <Text style={[styles.emptyHintText, { color: colors.textMuted }]}>
              Перейдіть у Дошки → відкрийте дошку → натисніть на комірку → Прив'язати трекер цілі
            </Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // ── Momentum headline ──
  function momentumHeadline(): string {
    if (stats.streak >= 5) return `${stats.streak}-day streak — keep it up!`;
    if (stats.movingThisWeek > 0) return `${stats.movingThisWeek} goal${stats.movingThisWeek !== 1 ? 's' : ''} moving this week`;
    if (stats.achieved > 0) return `${stats.achieved} goal${stats.achieved !== 1 ? 's' : ''} achieved`;
    return `${stats.inProgress} goal${stats.inProgress !== 1 ? 's' : ''} in progress`;
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Progress</Text>
          <Text style={[styles.subtitle, { color: colors.emerald }]}>
            {momentumHeadline()}
          </Text>
        </View>

        {/* Momentum card — leads with "This Week" not a static percentage */}
        <View style={[styles.overallCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <LinearGradient
            colors={[Palette.emerald900 + '88', 'transparent']}
            style={StyleSheet.absoluteFill}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />

          {/* This Week section — leads the card */}
          <View style={styles.thisWeekRow}>
            <View>
              <Text style={[styles.thisWeekLabel, { color: colors.textMuted }]}>This week</Text>
              <Text style={[styles.thisWeekValue, { color: colors.text }]}>
                {stats.activeDaysThisWeek} активних {stats.activeDaysThisWeek === 1 ? 'day' : (stats.activeDaysThisWeek > 1 && stats.activeDaysThisWeek < 5 ? 'day' : 'days')}
              </Text>
            </View>
            {stats.streak > 0 && (
              <View style={[styles.streakBadge, { backgroundColor: Palette.gold + '22', borderColor: Palette.gold + '44' }]}>
                <Ionicons name="flame" size={14} color={Palette.gold} />
                <Text style={[styles.streakText, { color: Palette.gold }]}>{stats.streak} day streak</Text>
              </View>
            )}
          </View>

          <WeeklyActivity activity={stats.weekActivity} />

          {/* Overall progress — secondary, below the week view */}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.overallRow}>
            <Text style={[styles.overallLabel, { color: colors.textMuted }]}>Overall Progress</Text>
            <Text style={[styles.overallPct, { color: colors.emerald }]}>{Math.round(stats.overall)}%</Text>
          </View>
          <ProgressBar progress={stats.overall} height={6} gradientColors={[Palette.emerald400, Palette.emerald700]} />

          {/* Summary row — momentum framing */}
          <View style={styles.summaryRow}>
            {[
              { label: 'In Progress', value: stats.inProgress, color: colors.emerald },
              { label: 'Achieved', value: stats.achieved, color: Palette.gold },
              { label: 'Boards', value: boards.length, color: colors.text },
              { label: 'Total Goals', value: stats.total, color: colors.textMuted },
            ].map((item, i, arr) => (
              <React.Fragment key={item.label}>
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryNum, { color: item.color }]}>{item.value}</Text>
                  <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>{item.label}</Text>
                </View>
                {i < arr.length - 1 && <View style={[styles.summaryDiv, { backgroundColor: colors.border }]} />}
              </React.Fragment>
            ))}
          </View>
        </View>

        {/* Focus Zone — what to work on today */}
        {focusTrackers.length > 0 && (
          <>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderLeft}>
                <Ionicons name="locate" size={16} color={colors.emerald} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Focus Zone</Text>
              </View>
              <Text style={[styles.sectionMeta, { color: colors.textMuted }]}>Tap to view in Trackers</Text>
            </View>

            {focusTrackers.map(({ tracker, progress, status }, idx) => {
              const catColor = CATEGORY_COLORS[tracker.category as keyof typeof CATEGORY_COLORS] ?? colors.emerald;
              return (
                <FocusCard
                  key={tracker.id}
                  tracker={tracker}
                  progress={progress}
                  status={status}
                  catColor={catColor}
                  index={idx}
                  onPress={() => {
                    setPendingTrackerFilter(tracker.category);
                    router.navigate('/(tabs)/trackers');
                  }}
                />
              );
            })}
          </>
        )}

        {/* Balance Wheel — only meaningful with data */}
        {Object.keys(stats.categories).length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Life Balance</Text>
            <View style={[styles.wheelCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <BalanceWheel values={stats.categories} size={260} onCategoryPress={(cat) => setSelectedCat(prev => prev === cat ? null : cat)} />
            </View>
          </>
        )}

        {selectedCat && (
          <>
            <View style={styles.catFilterRow}>
              <View style={[styles.catFilterDot, { backgroundColor: CAT_COLORS[selectedCat] }]} />
              <Text style={[styles.catFilterLabel, { color: colors.text }]}>{selectedCat}</Text>
              <TouchableOpacity onPress={() => setSelectedCat(null)} style={styles.catFilterClose}>
                <Ionicons name="close" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            {trackers.filter(t => t.category === selectedCat).length === 0 ? (
              <Text style={[styles.catEmpty, { color: colors.textMuted }]}>No {selectedCat} trackers yet.</Text>
            ) : (
              trackers.filter(t => t.category === selectedCat).map(tracker => (
                <TrackerCard
                  key={tracker.id}
                  tracker={tracker}
                  onUpdate={updateTracker}
                  onDelete={() => removeTracker(tracker.id)}
                />
              ))
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { padding: Spacing.xl, gap: Spacing.lg, paddingBottom: 32 },
  header: { gap: 4 },
  title: { fontSize: FontSize.xl, fontWeight: '800' },
  subtitle: { fontSize: FontSize.sm, fontWeight: '600' },

  // Empty state
  emptyContainer: { flex: 1, alignItems: 'center', gap: Spacing.lg, paddingTop: 60, paddingHorizontal: Spacing.xl },
  emptyIconWrap: { width: 100, height: 100, borderRadius: 50, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: FontSize.lg, fontWeight: '700', textAlign: 'center' },
  emptyBody: { fontSize: FontSize.sm, textAlign: 'center', lineHeight: 22 },
  emptyHint: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    borderWidth: 1, borderRadius: Radius.md,
    padding: Spacing.md, marginTop: Spacing.sm,
  },
  emptyHintText: { fontSize: FontSize.xs, lineHeight: 18, flex: 1 },

  // Momentum card
  overallCard: {
    borderRadius: Radius.xl, borderWidth: 1,
    padding: Spacing.xl, gap: Spacing.lg, overflow: 'hidden',
  },
  thisWeekRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  thisWeekLabel: { fontSize: FontSize.xs, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8 },
  thisWeekValue: { fontSize: FontSize.xl, fontWeight: '800', marginTop: 2 },
  streakBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: Radius.full, borderWidth: 1,
  },
  streakText: { fontSize: FontSize.xs, fontWeight: '700' },

  divider: { height: 1 },
  overallRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  overallLabel: { fontSize: FontSize.sm, fontWeight: '500' },
  overallPct: { fontSize: FontSize.md, fontWeight: '800' },

  summaryRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  summaryItem: { alignItems: 'center', gap: 3 },
  summaryNum: { fontSize: FontSize.lg, fontWeight: '700' },
  summaryLabel: { fontSize: FontSize.xs },
  summaryDiv: { width: 1, height: 28 },

  sectionHeaderRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  sectionHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionTitle: { fontSize: FontSize.md, fontWeight: '700' },
  sectionMeta: { fontSize: FontSize.xs, fontWeight: '500' },

  // Focus Zone cards
  focusCard: {
    flexDirection: 'row',
    borderRadius: Radius.lg, borderWidth: 1,
    overflow: 'hidden', minHeight: 76,
  },
  focusAccent: { width: 4 },
  focusBody: { flex: 1, padding: 14, gap: 8 },
  focusTopRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  focusTitle: { flex: 1, fontSize: FontSize.base, fontWeight: '700' },
  focusRightRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  focusStatusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: Radius.full, flexShrink: 0,
  },
  focusStatusText: { fontSize: 10, fontWeight: '700' },
  focusProgressRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  focusPct: { fontSize: FontSize.xs, fontWeight: '800', flexShrink: 0, width: 32, textAlign: 'right' },
  focusMeta: { fontSize: FontSize.xs },
  wheelCard: {
    borderRadius: Radius.xl, borderWidth: 1,
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    overflow: 'hidden',
  },
  catFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  catFilterDot: { width: 10, height: 10, borderRadius: 5 },
  catFilterLabel: { fontSize: FontSize.md, fontWeight: '700', flex: 1 },
  catFilterClose: { padding: 4 },
  catEmpty: { fontSize: FontSize.sm, textAlign: 'center', paddingVertical: Spacing.base },
});
