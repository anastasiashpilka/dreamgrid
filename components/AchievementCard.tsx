import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { forwardRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ViewStyle
} from 'react-native';

import { FontSize, Palette, Radius, Spacing } from '@/constants/Theme';
import { CATEGORY_COLORS } from '@/lib/presets';
import { GoalTracker, VisionBoard } from '@/lib/types';

// 9:16 ratio
const CARD_WIDTH = 390;
const CARD_HEIGHT = Math.round((CARD_WIDTH * 16) / 9);

interface AchievementCardProps {
  board: VisionBoard;
  trackers: GoalTracker[];
  progress: number;
  userName?: string;
  style?: ViewStyle;
}

const AchievementCard = forwardRef<View, AchievementCardProps>(
  ({ board, trackers, progress, userName = 'Sofia', style }, ref) => {
    const linkedTrackers = trackers.filter(t => t.visionBoardId === board.id);
    const completedCount = linkedTrackers.filter(t => t.completed).length;
    const accentColor = CATEGORY_COLORS[board.category] ?? Palette.emerald500;
    const progressAngle = Math.round(progress);
    const isCompleted = progress >= 100;

    return (
      <View
        ref={ref}
        style={[styles.card, style]}
        collapsable={false}
      >
        {/* Deep background gradient */}
        <LinearGradient
          colors={[Palette.bgDeep, '#0D1F19', '#0B1512']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Radial glow overlay (faked with a large blurred circle via opacity gradient) */}
        <LinearGradient
          colors={[Palette.emerald900 + 'CC', Palette.bgDeep + '00']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 0.6 }}
          style={[StyleSheet.absoluteFill, { borderRadius: Radius.xxl }]}
        />

        {/* Top: App brand */}
        <View style={styles.topRow}>
          <View style={styles.brandPill}>
            <View style={styles.brandDot} />
            <Text style={styles.brandText}>DreamGrid</Text>
          </View>
          <Text style={styles.dateText}>
            {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </Text>
        </View>

        {/* Center: Progress ring visualization */}
        <View style={styles.centerSection}>
          {/* Decorative corner lines */}
          <View style={[styles.cornerLine, styles.cornerTL]} />
          <View style={[styles.cornerLine, styles.cornerTR]} />
          <View style={[styles.cornerLine, styles.cornerBL]} />
          <View style={[styles.cornerLine, styles.cornerBR]} />

          {/* Category badge */}
          <View style={[styles.categoryBadge, { backgroundColor: accentColor + '22', borderColor: accentColor + '55' }]}>
            <Text style={[styles.categoryText, { color: accentColor }]}>
              {board.category.toUpperCase()}
            </Text>
          </View>

          {/* Goal title */}
          <Text style={styles.goalTitle} numberOfLines={2}>
            {board.title}
          </Text>

          {/* Progress circle */}
          <View style={styles.progressCircleOuter}>
            <LinearGradient
              colors={[Palette.emerald400, Palette.emerald700]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.progressCircleGradient}
            />
            <View style={styles.progressCircleInner}>
              <Text style={styles.progressNumber}>{progressAngle}%</Text>
              <Text style={styles.progressLabel}>Complete</Text>
            </View>
          </View>

          {/* Milestones stat row */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{linkedTrackers.length}</Text>
              <Text style={styles.statLabel}>Trackers</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: Palette.borderLight }]} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{completedCount}</Text>
              <Text style={styles.statLabel}>Achieved</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: Palette.borderLight }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: Palette.gold }]}>
                {isCompleted ? '★' : `${board.slots.filter(s => s.imageUri).length}`}
              </Text>
              <Text style={styles.statLabel}>{isCompleted ? 'Done' : 'Visions'}</Text>
            </View>
          </View>
        </View>

        {/* Gold progress bar */}
        <View style={styles.progressBarTrack}>
          <LinearGradient
            colors={[Palette.gold, Palette.goldLight, Palette.gold]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.progressBarFill, { width: `${Math.max(2, progress)}%` }]}
          />
        </View>

        {/* Bottom: Quote + username */}
        <View style={styles.bottomSection}>
          <LinearGradient
            colors={['transparent', Palette.bgDeep + 'EE']}
            style={styles.bottomGradient}
          />
          <Text style={styles.quoteText}>
            {isCompleted
              ? '"The secret of getting ahead is getting started."'
              : '"A goal without a plan is just a wish."'}
          </Text>
          <View style={styles.userRow}>
            <View style={[styles.avatarDot, { backgroundColor: accentColor }]}>
              <Text style={styles.avatarLetter}>{userName[0].toUpperCase()}</Text>
            </View>
            <View>
              <Text style={styles.userName}>{userName}</Text>
              <Text style={styles.userSub}>via DreamGrid App</Text>
            </View>
            {isCompleted && (
              <View style={styles.completedBadge}>
                <Ionicons name="checkmark-circle" size={16} color={Palette.gold} />
                <Text style={styles.completedText}>ACHIEVED</Text>
              </View>
            )}
          </View>
        </View>
      </View>
    );
  },
);

AchievementCard.displayName = 'AchievementCard';
export default AchievementCard;

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    backgroundColor: Palette.bgDeep,
    justifyContent: 'space-between',
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.xl,
  },

  // Top
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Palette.emerald900 + 'AA',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Palette.emerald700,
  },
  brandDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Palette.emerald400,
  },
  brandText: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Palette.emerald400,
    letterSpacing: 0.5,
  },
  dateText: {
    fontSize: FontSize.xs,
    color: Palette.textMuted,
    fontWeight: '500',
  },

  // Center
  centerSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
    paddingVertical: Spacing.xl,
    position: 'relative',
  },

  // Corner decoration lines
  cornerLine: {
    position: 'absolute',
    borderColor: Palette.emerald700 + '88',
    width: 24,
    height: 24,
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 1.5, borderLeftWidth: 1.5 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 1.5, borderRightWidth: 1.5 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 1.5, borderLeftWidth: 1.5 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 1.5, borderRightWidth: 1.5 },

  categoryBadge: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  categoryText: {
    fontSize: FontSize.xs,
    fontWeight: '800',
    letterSpacing: 2,
  },

  goalTitle: {
    fontSize: FontSize.xxl,
    fontWeight: '900',
    color: Palette.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.5,
    lineHeight: 36,
    paddingHorizontal: Spacing.md,
  },

  // Progress circle
  progressCircleOuter: {
    width: 140,
    height: 140,
    borderRadius: 70,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Palette.emerald500,
    shadowOpacity: 0.5,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  progressCircleGradient: { ...StyleSheet.absoluteFillObject },
  progressCircleInner: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: Palette.bgDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressNumber: {
    fontSize: FontSize.xxxl,
    fontWeight: '900',
    color: Palette.emerald400,
    lineHeight: 40,
  },
  progressLabel: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Palette.textMuted,
    letterSpacing: 1,
  },

  // Stats
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xl,
    backgroundColor: Palette.bgSurface + 'AA',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  statItem: { alignItems: 'center', gap: 2 },
  statValue: { fontSize: FontSize.lg, fontWeight: '800', color: Palette.textPrimary },
  statLabel: { fontSize: FontSize.xs, color: Palette.textMuted, fontWeight: '500' },
  statDivider: { width: 1, height: 28, opacity: 0.4 },

  // Progress bar
  progressBarTrack: {
    height: 3,
    backgroundColor: Palette.border,
    borderRadius: 2,
    overflow: 'hidden',
    marginHorizontal: Spacing.xs,
  },
  progressBarFill: { height: '100%', borderRadius: 2 } as ViewStyle,

  // Bottom
  bottomSection: { gap: Spacing.md, position: 'relative' },
  bottomGradient: {
    position: 'absolute',
    top: -40,
    left: 0,
    right: 0,
    height: 40,
  },
  quoteText: {
    fontSize: FontSize.sm,
    color: Palette.textMuted,
    textAlign: 'center',
    fontStyle: 'italic',
    lineHeight: 20,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatarDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { fontSize: FontSize.base, fontWeight: '800', color: Palette.bgDeep },
  userName: { fontSize: FontSize.sm, fontWeight: '700', color: Palette.textPrimary },
  userSub: { fontSize: FontSize.xs, color: Palette.textMuted },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 'auto',
    backgroundColor: Palette.gold + '22',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Palette.gold + '44',
  },
  completedText: {
    fontSize: FontSize.xs,
    fontWeight: '800',
    color: Palette.gold,
    letterSpacing: 1,
  },
});

export { CARD_HEIGHT, CARD_WIDTH };

