import BoardListCard from '@/components/BoardListCard';
import TemplateGallery, { TemplateGalleryRef } from '@/components/TemplateGallery';
import { FontSize, Palette, Radius, Spacing } from '@/constants/Theme';
import { useTheme } from '@/context/ThemeContext';
import { useTrackers } from '@/hooks/useTrackers';
import { useVisions } from '@/hooks/useVisions';
import { Category, SlotCount } from '@/lib/types';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, type Href } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const LAYOUTS: { count: SlotCount; label: string; rows: number }[] = [
  { count: 4, label: '4 Slots Grid', rows: 2 },
  { count: 6, label: '6 Slots Grid', rows: 3 },
  { count: 8, label: '8 Slots Grid', rows: 4 },
];

const CATEGORIES: Category[] = ['Career', 'Health', 'Wealth', 'Social', 'Personal'];

export default function VisionsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { boards, loading, isOffline, addBoard, reload } = useVisions();
  const { trackers } = useTrackers();

  const [showAdd, setShowAdd] = useState(false);
  const [selLayout, setSelLayout] = useState<SlotCount>(4);
  const [selCategory, setSelCategory] = useState<Category>('Career');
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const galleryRef = useRef<TemplateGalleryRef>(null);

  // FAB animation
  const fabScale = useSharedValue(1);
  const fabStyle = useAnimatedStyle(() => ({
    transform: [{ scale: fabScale.value }],
  }));

  const handleFabPress = () => {
    fabScale.value = withSequence(
      withTiming(0.88, { duration: 80 }),
      withSpring(1, { damping: 12 }),
    );
    setShowAdd(true);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  const confirmAdd = async () => {
    setCreating(true);
    await addBoard(selLayout, selCategory);
    setCreating(false);
    setShowAdd(false);
  };

  const getBoardProgress = (boardId: string) => {
    const linked = trackers.filter(t => t.visionBoardId === boardId);
    if (!linked.length) return 0;
    return linked.reduce((sum, t) => sum + t.progress, 0) / linked.length;
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={[styles.headerTitle, { color: colors.text }]}>My Boards</Text>
            <Text style={[styles.headerSub, { color: colors.textMuted }]}>
              {boards.length} {boards.length === 1 ? 'дошка' : (boards.length > 1 && boards.length < 5 ? 'дошки' : 'дошок')}
            </Text>
          </View>
        </View>
        { }
        {(() => {
          const activeTrackers = trackers.filter(t => !t.completed && t.progress > 0);
          const topTracker = activeTrackers.sort((a, b) => b.progress - a.progress)[0];
          if (!topTracker) return null;
          return (
            <View style={[styles.momentumStrip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Ionicons name="flame" size={13} color={Palette.gold} style={{ flexShrink: 0 }} />
              <Text style={[styles.momentumText, { color: colors.textMuted }]} numberOfLines={1} ellipsizeMode="tail">
                <Text style={{ color: colors.text, fontWeight: '700' }}>{topTracker.title}</Text>
                {' · '}{Math.round(topTracker.progress)}% completed
              </Text>
            </View>
          );
        })()}
      </View>

      {/* Offline/Cache Notification Banner */}
      {isOffline && (
        <View style={[styles.offlineBanner, { backgroundColor: Palette.gold + '22', borderColor: Palette.gold + '55' }]}>
          <Ionicons name="cloud-offline" size={16} color={Palette.gold} />
          <Text style={[styles.offlineText, { color: Palette.gold }]}>
            Перегляд локальних даних. Помилка синхронізації.
          </Text>
        </View>
      )}

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.emerald} size="large" />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.emerald}
            />
          }
        >
          {boards.length === 0 ? (
            <View style={styles.empty}>
              <View style={[styles.emptyIcon, { backgroundColor: colors.surface }]}>
                <Ionicons name="grid-outline" size={40} color={colors.textMuted} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>Створіть свою першу дошку</Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                Дошка візуалізації — це місце, де ваші цілі стають реальністю. Наповніть її образами життя, яке ви будуєте.
              </Text>
              <TouchableOpacity
                style={[styles.emptyAction, { backgroundColor: colors.emerald }]}
                onPress={() => setShowAdd(true)}
              >
                <Ionicons name="add" size={18} color={Palette.bgDeep} />
                <Text style={[styles.emptyActionText, { color: Palette.bgDeep }]}>Створити дошку візуалізації</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => galleryRef.current?.open()}
                style={styles.emptyTemplateLink}
              >
                <Ionicons name="sparkles-outline" size={14} color={colors.emerald} />
                <Text style={[styles.emptyTemplateLinkText, { color: colors.emerald }]}>Або перегляньте шаблони цілей</Text>
              </TouchableOpacity>
            </View>
          ) : (
            boards.map(board => (
              <BoardListCard
                key={board.id}
                board={board}
                progress={getBoardProgress(board.id)}
                onPress={() => router.push(`/board/${board.id}` as Href)}
              />
            ))
          )}
          {/* Spacer so last card isn't hidden by FAB */}
          <View style={{ height: 80 }} />
        </ScrollView>
      )}

      {/* FAB */}
      <Animated.View style={[styles.fab, fabStyle]}>
        <TouchableOpacity
          style={[styles.fabBtn, { backgroundColor: colors.emerald }]}
          onPress={handleFabPress}
          activeOpacity={1}
          accessibilityLabel="Create new vision board"
          accessibilityRole="button"
        >
          <Ionicons name="add" size={28} color={Palette.bgDeep} />
        </TouchableOpacity>
      </Animated.View>

      {/* ── Create Board Sheet ── */}
      <Modal visible={showAdd} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.handle, { backgroundColor: colors.border }]} />

            <View style={styles.modalHeaderRow}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Нова дошка мрій</Text>
              <TouchableOpacity onPress={() => setShowAdd(false)}>
                <Ionicons name="close" size={22} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.modalSub, { color: colors.textMuted }]}>Сітка</Text>
            <View style={styles.layoutGrid}>
              {LAYOUTS.map(l => {
                const isSelected = selLayout === l.count;
                return (
                  <TouchableOpacity
                    key={l.count}
                    style={[
                      styles.layoutOption,
                      {
                        backgroundColor: isSelected ? colors.emerald + '22' : colors.surface,
                        borderColor: isSelected ? colors.emerald : colors.border,
                      },
                    ]}
                    onPress={() => setSelLayout(l.count)}
                  >
                    <View style={{ gap: 3 }}>
                      {Array.from({ length: l.rows }).map((_, r) => (
                        <View key={r} style={{ flexDirection: 'row', gap: 3 }}>
                          {[0, 1].map(c => (
                            <View
                              key={c}
                              style={[
                                styles.miniCell,
                                { backgroundColor: isSelected ? colors.emerald + '88' : colors.border },
                              ]}
                            />
                          ))}
                        </View>
                      ))}
                    </View>
                    <Text style={[styles.layoutLabel, { color: isSelected ? colors.emerald : colors.textMuted }]}>
                      {l.count} комірок
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.modalSub, { color: colors.textMuted }]}>Категорія</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
              {CATEGORIES.map(c => {
                const sel = selCategory === c;
                return (
                  <TouchableOpacity
                    key={c}
                    style={[
                      styles.catChip,
                      { backgroundColor: sel ? colors.emerald + '20' : colors.surface, borderColor: sel ? colors.emerald : colors.border },
                    ]}
                    onPress={() => setSelCategory(c)}
                  >
                    <Text style={[styles.catChipText, { color: sel ? colors.emerald : colors.textMuted }]}>
                      {c}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TouchableOpacity
              style={{ borderRadius: Radius.lg, overflow: 'hidden', opacity: creating ? 0.7 : 1 }}
              onPress={confirmAdd}
              disabled={creating}
            >
              <LinearGradient
                colors={[Palette.emerald400, Palette.emerald700]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.confirmGradient}
              >
                {creating ? (
                  <ActivityIndicator color={Palette.bgDeep} size="small" />
                ) : (
                  <>
                    <Ionicons name="arrow-forward" size={18} color={Palette.bgDeep} />
                    <Text style={styles.confirmText}>Створити та відкрити</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.templateLink}
              onPress={() => { setShowAdd(false); galleryRef.current?.open(); }}
            >
              <Ionicons name="sparkles-outline" size={14} color={colors.emerald} />
              <Text style={[styles.templateLinkText, { color: colors.emerald }]}>Використати готовий шаблон</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      {/* Template Gallery (full-screen modal, managed by ref) */}
      <TemplateGallery ref={galleryRef} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: Spacing.sm,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: { fontSize: FontSize.xl, fontWeight: '800' },
  headerSub: { fontSize: FontSize.sm, marginTop: 2 },
  momentumStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  momentumText: {
    fontSize: FontSize.xs,
    flex: 1,
    flexShrink: 1,
  },

  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    borderWidth: 1,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    marginBottom: Spacing.xs,
  },
  offlineText: { fontSize: FontSize.xs, fontWeight: '700' },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: Spacing.xl, paddingTop: Spacing.sm, gap: Spacing.base },

  empty: { alignItems: 'center', gap: Spacing.lg, paddingTop: 60, paddingHorizontal: Spacing.xl },
  emptyIcon: { width: 90, height: 90, borderRadius: 45, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: FontSize.lg, fontWeight: '700' },
  emptySub: { fontSize: FontSize.sm, textAlign: 'center', lineHeight: 22 },
  emptyAction: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: Spacing.xl, paddingVertical: 14,
    borderRadius: Radius.full,
  },
  emptyActionText: { fontSize: FontSize.base, fontWeight: '700' },
  emptyTemplateLink: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: -Spacing.sm },
  emptyTemplateLinkText: { fontSize: FontSize.sm, fontWeight: '600' },

  // FAB
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
  },
  fabBtn: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Palette.emerald500,
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },

  // Modal
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.7)' },

  templateLink: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center', paddingVertical: 4 },
  templateLinkText: { fontSize: FontSize.sm, fontWeight: '600' },
  modalSheet: {
    borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl,
    borderWidth: 1, padding: Spacing.xl, gap: Spacing.lg, paddingBottom: 40,
  },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center' },
  modalHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: FontSize.xl, fontWeight: '800' },
  modalSub: { fontSize: FontSize.xs, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  layoutGrid: { flexDirection: 'row', gap: Spacing.sm },
  layoutOption: {
    flex: 1, borderRadius: Radius.md, borderWidth: 1.5,
    padding: Spacing.md, alignItems: 'center', gap: 8,
  },
  miniCell: { width: 14, height: 14, borderRadius: 3 },
  layoutLabel: { fontSize: FontSize.xs, fontWeight: '600', textAlign: 'center' },
  catRow: { gap: Spacing.sm },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.full, borderWidth: 1 },
  catChipText: { fontSize: FontSize.sm, fontWeight: '600' },
  confirmGradient: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 16, borderRadius: Radius.lg,
  },
  confirmText: { fontSize: FontSize.base, fontWeight: '700', color: Palette.bgDeep },
});
