import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, type Href } from 'expo-router';
import React, { forwardRef, useCallback, useImperativeHandle, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { FontSize, Palette, Radius, Spacing } from '@/constants/Theme';
import { useTheme } from '@/context/ThemeContext';
import { useTrackers } from '@/hooks/useTrackers';
import { useVisions } from '@/hooks/useVisions';
import { CATEGORY_COLORS, GOAL_PRESETS, GoalPreset } from '@/lib/presets';
import { Category } from '@/lib/types';

const { height: SCREEN_H } = Dimensions.get('window');

// ─── Public ref type ──────────────────────────────────────────────────────────

export interface TemplateGalleryRef {
  open: () => void;
  close: () => void;
}

// ─── Category filter tabs ─────────────────────────────────────────────────────

const FILTER_TABS: Array<Category | 'All'> = ['All', 'Career', 'Health', 'Wealth', 'Social', 'Personal'];

// ─── Single Preset Card ────────────────────────────────────────────────────────

interface PresetCardProps {
  preset: GoalPreset;
  onSelect: (preset: GoalPreset) => void;
  isLoading: boolean;
}

function PresetCard({ preset, onSelect, isLoading }: PresetCardProps) {
  const { colors } = useTheme();
  const accentColor = CATEGORY_COLORS[preset.category] ?? Palette.emerald500;
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[animStyle, styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {/* Gradient header strip */}
      <LinearGradient
        colors={[accentColor + '33', accentColor + '11']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.cardHeader}
      >
        <Text style={styles.cardEmoji}>{preset.emoji}</Text>
        <View style={[styles.categoryBadge, { backgroundColor: accentColor + '22', borderColor: accentColor + '55' }]}>
          <Text style={[styles.categoryBadgeText, { color: accentColor }]}>{preset.category}</Text>
        </View>
      </LinearGradient>

      {/* Body */}
      <View style={styles.cardBody}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>{preset.title}</Text>

        {/* Milestones preview */}
        <View style={styles.milestonesPreview}>
          {preset.milestones.slice(0, 3).map((m, i) => (
            <View key={i} style={styles.milestoneRow}>
              <View style={[styles.milestoneDot, { backgroundColor: accentColor }]} />
              <Text style={[styles.milestoneText, { color: colors.textMuted }]} numberOfLines={1}>
                {m}
              </Text>
            </View>
          ))}
          {preset.milestones.length > 3 && (
            <Text style={[styles.moreMilestones, { color: colors.textMuted }]}>
              +{preset.milestones.length - 3} more steps
            </Text>
          )}
        </View>

        {/* Financial target pill */}
        {preset.financial_target !== null && (
          <View style={[styles.financialPill, { backgroundColor: Palette.gold + '22', borderColor: Palette.gold + '44' }]}>
            <Ionicons name="wallet-outline" size={12} color={Palette.gold} />
            <Text style={styles.financialText}>
              Target: ${preset.financial_target.toLocaleString()}
            </Text>
          </View>
        )}

        {/* CTA */}
        <TouchableOpacity
          onPress={() => {
            scale.value = withTiming(0.96, { duration: 80 }, () => {
              scale.value = withSpring(1, { damping: 12 });
              runOnJS(onSelect)(preset);
            });
          }}
          disabled={isLoading}
          style={{ borderRadius: Radius.lg, overflow: 'hidden', marginTop: Spacing.sm }}
        >
          <LinearGradient
            colors={[accentColor, accentColor + 'CC']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.ctaGradient}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Text style={styles.ctaText}>Use This Template</Text>
                <Ionicons name="arrow-forward" size={14} color="#fff" />
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

// ─── Main Gallery Component ────────────────────────────────────────────────────

const TemplateGallery = forwardRef<TemplateGalleryRef>((_, ref) => {
  const { colors } = useTheme();
  const router = useRouter();
  const { addBoard, updateBoard, boards } = useVisions();
  const { addTracker } = useTrackers();

  const [visible, setVisible] = useState(false);
  const [filter, setFilter] = useState<Category | 'All'>('All');
  const [loadingId, setLoadingId] = useState<string | null>(null);

  // ── Expose open/close to parent ──
  useImperativeHandle(ref, () => ({
    open: () => setVisible(true),
    close: () => setVisible(false),
  }));

  const filteredPresets =
    filter === 'All' ? GOAL_PRESETS : GOAL_PRESETS.filter(p => p.category === filter);

  // ── Clone preset → Supabase ──────────────────────────────────────────────────
  const handleSelectPreset = useCallback(
    async (preset: GoalPreset) => {
      setLoadingId(preset.id);
      try {
        // 1. Create the vision board
        const boardId = await addBoard(4, preset.category as Category, preset.title);

        // 2. Build the checklist items from milestones
        const checklistItems = preset.milestones.map((text, i) => ({
          id: `${Date.now()}_${i}`,
          text,
          completed: false,
        }));

        // 3. Create a checklist tracker linked to the board
        const trackerId = await addTracker(
          preset.title,
          preset.category as Category,
          'checklist',
          boardId,
          { checklist: checklistItems },
        );

        // 4. If a financial target exists, also create a financial tracker
        if (preset.financial_target !== null) {
          await addTracker(
            `${preset.title} — Savings`,
            preset.category as Category,
            'financial',
            boardId,
            {
              financial: {
                current: 0,
                target: preset.financial_target,
                label: 'Savings Goal',
              },
            },
          );
        }

        // 5. Attach the AI prompt to slot 0 so the board opens ready to generate.
        //    Find the freshly-created board in context state and seed slot 0.
        const freshBoard = boards.find(b => b.id === boardId);
        if (freshBoard) {
          const slot0 = { id: '0', aiPrompt: preset.ai_image_prompt };
          await updateBoard({
            ...freshBoard,
            slots: [slot0],
            updatedAt: new Date().toISOString(),
          });
        }

        setVisible(false);
        router.push(`/board/${boardId}` as Href);
      } catch (err) {
        console.error('[TemplateGallery] clone error:', err);
      } finally {
        setLoadingId(null);
      }
    },
    [addBoard, addTracker, router],
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setVisible(false)}
    >
      <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <View>
            <Text style={[styles.headerTitle, { color: colors.text }]}>Goal Templates</Text>
            <Text style={[styles.headerSub, { color: colors.textMuted }]}>
              Choose a proven path to start instantly
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setVisible(false)}
            style={[styles.closeBtn, { backgroundColor: colors.surface }]}
          >
            <Ionicons name="close" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Category filter tabs — fixed wrap, no scrolling */}
        <View style={[styles.filterRow, { borderBottomColor: colors.border }]}>
          {FILTER_TABS.map(tab => {
            const isActive = filter === tab;
            const accentColor = tab === 'All' ? Palette.emerald500 : (CATEGORY_COLORS[tab as Category] ?? Palette.emerald500);
            return (
              <TouchableOpacity
                key={tab}
                onPress={() => setFilter(tab as Category | 'All')}
                style={[
                  styles.filterTab,
                  {
                    backgroundColor: isActive ? accentColor + '22' : 'transparent',
                    borderColor: isActive ? accentColor : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterTabText,
                    { color: isActive ? accentColor : colors.textSec },
                  ]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Cards list */}
        <ScrollView
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        >
          {/* Decorative intro strip */}
          <LinearGradient
            colors={[Palette.emerald900 + 'AA', Palette.bgDeep + '00']}
            style={styles.heroStrip}
          >
            <Text style={styles.heroLabel}>✦ CURATED FOR YOUR AMBITIONS ✦</Text>
          </LinearGradient>

          {filteredPresets.map(preset => (
            <PresetCard
              key={preset.id}
              preset={preset}
              onSelect={handleSelectPreset}
              isLoading={loadingId === preset.id}
            />
          ))}

          <View style={{ height: Spacing.xxxl }} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
});

TemplateGallery.displayName = 'TemplateGallery';
export default TemplateGallery;

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: FontSize.xl, fontWeight: '800' },
  headerSub: { fontSize: FontSize.sm, marginTop: 2 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },

  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  filterTab: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  filterTabText: { fontSize: FontSize.sm, fontWeight: '600', includeFontPadding: false },

  list: { padding: Spacing.xl, gap: Spacing.lg },

  heroStrip: {
    borderRadius: Radius.md,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  heroLabel: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    letterSpacing: 2,
    color: Palette.emerald400,
  },

  // Card
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  cardEmoji: { fontSize: 32 },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  categoryBadgeText: { fontSize: FontSize.xs, fontWeight: '700', letterSpacing: 0.5 },

  cardBody: { padding: Spacing.lg, gap: Spacing.sm },
  cardTitle: { fontSize: FontSize.md, fontWeight: '800', letterSpacing: -0.3 },

  milestonesPreview: { gap: 6, marginTop: 4 },
  milestoneRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  milestoneDot: { width: 5, height: 5, borderRadius: 3 },
  milestoneText: { fontSize: FontSize.xs, flex: 1, lineHeight: 16 },
  moreMilestones: { fontSize: FontSize.xs, fontStyle: 'italic', marginTop: 2 },

  financialPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
    marginTop: 4,
  },
  financialText: { fontSize: FontSize.xs, fontWeight: '700', color: Palette.gold },

  ctaGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: Radius.lg,
  },
  ctaText: { fontSize: FontSize.sm, fontWeight: '700', color: '#fff' },
});
