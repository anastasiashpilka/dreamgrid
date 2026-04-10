import TrackerCard from '@/components/TrackerCard';
import { FontSize, Palette, Radius, Spacing } from '@/constants/Theme';
import { useTheme } from '@/context/ThemeContext';
import { useTrackers } from '@/hooks/useTrackers';
import { calcProgress } from '@/lib/calcProgress';
import { consumePendingTrackerFilter } from '@/lib/navigationStore';
import { Category, TrackerType } from '@/lib/types';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const CATEGORIES: Category[] = ['Career', 'Health', 'Wealth', 'Social', 'Personal'];
const TRACKER_TYPES: { type: TrackerType; icon: string; label: string; desc: string }[] = [
  { type: 'financial', icon: 'cash-outline', label: 'Financial', desc: 'Track savings or budgets' },
  { type: 'checklist', icon: 'checkbox-outline', label: 'Checklist', desc: 'Complete milestone tasks' },
  { type: 'habit', icon: 'flame-outline', label: 'Habit', desc: 'Build daily streaks' },
  { type: 'units', icon: 'bar-chart-outline', label: 'Units', desc: 'Count anything by number' },
];

const CATEGORY_ICONS: Record<Category, string> = {
  Career: 'briefcase-outline',
  Health: 'heart-outline',
  Wealth: 'trending-up-outline',
  Social: 'people-outline',
  Personal: 'person-outline',
};

export default function TrackersScreen() {
  const { colors } = useTheme();
  const { trackers, loading, addTracker, updateTracker, removeTracker, reload } = useTrackers();

  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [selCat, setSelCat] = useState<Category>('Career');
  const [selType, setSelType] = useState<TrackerType>('financial');
  const [filterCat, setFilterCat] = useState<Category | 'All'>('All');
  const [fromFocusZone, setFromFocusZone] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Consume cross-tab navigation intent from Focus Zone
  useFocusEffect(useCallback(() => {
    const cat = consumePendingTrackerFilter();
    if (cat) {
      setFilterCat(cat as Category);
      setFromFocusZone(true);
    }
  }, []));

  const handleRefresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  const confirmAdd = () => {
    if (!title.trim()) return;
    addTracker(title.trim(), selCat, selType);
    setTitle('');
    setShowAdd(false);
  };

  const filtered =
    filterCat === 'All' ? trackers : trackers.filter(t => t.category === filterCat);

  const { activeCount, doneCount } = useMemo(() => {
    let active = 0;
    let done = 0;
    for (const t of trackers) {
      if (calcProgress(t) >= 100) done++;
      else active++;
    }
    return { activeCount: active, doneCount: done };
  }, [trackers]);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Active Trackers</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            All your goals in one place
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.emerald }]}
          onPress={() => setShowAdd(true)}
        >
          <Ionicons name="add" size={22} color={Palette.bgDeep} />
        </TouchableOpacity>
      </View>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <View style={[styles.statChip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.statTop}>
            <Ionicons name="flash" size={13} color={colors.emerald} />
            <Text style={[styles.statNum, { color: colors.text }]}>{activeCount}</Text>
          </View>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Active</Text>
        </View>
        <View style={[styles.statChip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.statTop}>
            <Ionicons name="trophy" size={13} color={Palette.gold} />
            <Text style={[styles.statNum, { color: colors.text }]}>{doneCount}</Text>
          </View>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Achieved</Text>
        </View>
        <View style={[styles.statChip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.statTop}>
            <Ionicons name="list" size={13} color={colors.textSec} />
            <Text style={[styles.statNum, { color: colors.text }]}>{trackers.length}</Text>
          </View>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Total</Text>
        </View>
      </View>

      {/* Category filter */}
      <View style={styles.filterWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          alwaysBounceHorizontal={false}
        >
          {(['All', ...CATEGORIES] as const).map(c => {
            const sel = filterCat === c;
            return (
              <TouchableOpacity
                key={c}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: sel ? colors.emerald + '20' : colors.surface,
                    borderColor: sel ? colors.emerald : colors.border,
                  },
                ]}
                onPress={() => setFilterCat(c)}
              >
                {c !== 'All' && (
                  <Ionicons
                    name={CATEGORY_ICONS[c as Category] as keyof typeof Ionicons.glyphMap}
                    size={12}
                    color={sel ? colors.emerald : colors.textMuted}
                  />
                )}
                <Text style={[styles.filterText, { color: sel ? colors.emerald : colors.textMuted }]}>
                  {c}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Focus Zone banner — shown when navigated from Stats */}
      {fromFocusZone && filterCat !== 'All' && (
        <View style={[styles.focusBanner, { backgroundColor: colors.emerald + '18', borderColor: colors.emerald + '44' }]}>
          <Ionicons name="locate" size={14} color={colors.emerald} />
          <Text style={[styles.focusBannerText, { color: colors.emerald }]}>
            Filtered from Focus Zone: <Text style={{ fontWeight: '700' }}>{filterCat}</Text>
          </Text>
          <TouchableOpacity onPress={() => { setFilterCat('All'); setFromFocusZone(false); }}>
            <Ionicons name="close-circle" size={16} color={colors.emerald} />
          </TouchableOpacity>
        </View>
      )}

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.emerald} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.emerald} />
          }
        >
          {filtered.length === 0 && (
            <View style={styles.empty}>
              <View style={[styles.emptyIconOuter, { borderColor: colors.border }]}>
                <View style={[styles.emptyIcon, { backgroundColor: colors.surface }]}>
                  {filterCat !== 'All' ? (
                    <Ionicons
                      name={CATEGORY_ICONS[filterCat] as keyof typeof Ionicons.glyphMap}
                      size={32}
                      color={colors.textMuted}
                    />
                  ) : (
                    <Ionicons name="bar-chart-outline" size={32} color={colors.textMuted} />
                  )}
                </View>
              </View>
              {filterCat === 'All' ? (
                <>
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>No goal trackers yet</Text>
                  <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                    Trackers measure real progress toward your goals — savings, habits, tasks, and more.
                  </Text>
                  <TouchableOpacity
                    style={[styles.emptyAction, { backgroundColor: colors.emerald }]}
                    onPress={() => setShowAdd(true)}
                  >
                    <Ionicons name="add" size={18} color={Palette.bgDeep} />
                    <Text style={[styles.emptyActionText, { color: Palette.bgDeep }]}>Add First Tracker</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>No {filterCat} trackers</Text>
                  <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                    Add a tracker in this category to start measuring your progress.
                  </Text>
                  <TouchableOpacity
                    style={[styles.emptyAction, { backgroundColor: colors.emerald }]}
                    onPress={() => { setSelCat(filterCat); setShowAdd(true); }}
                  >
                    <Ionicons name="add" size={18} color={Palette.bgDeep} />
                    <Text style={[styles.emptyActionText, { color: Palette.bgDeep }]}>Add {filterCat} Tracker</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}
          {filtered.map(tracker => (
            <TrackerCard
              key={tracker.id}
              tracker={tracker}
              onUpdate={updateTracker}
              onDelete={() => removeTracker(tracker.id)}
            />
          ))}
        </ScrollView>
      )}

      {/* Add Tracker Modal */}
      <Modal visible={showAdd} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <TouchableOpacity
            style={[styles.modalBackdrop, { justifyContent: 'flex-end' }]}
            activeOpacity={1}
            onPress={() => { setShowAdd(false); Keyboard.dismiss(); }}
          >
            <TouchableOpacity activeOpacity={1} onPress={() => Keyboard.dismiss()} style={{ alignSelf: 'stretch' }}>
              <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.handleWrap}>
                  <View style={[styles.handle, { backgroundColor: colors.border }]} />
                </View>
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.modalContent}
                  bounces={false}
                >
                  <View style={styles.modalHeaderRow}>
                    <Text style={[styles.modalTitle, { color: colors.text }]}>New Tracker</Text>
                    <TouchableOpacity onPress={() => { setShowAdd(false); Keyboard.dismiss(); }}>
                      <Ionicons name="close" size={22} color={colors.textMuted} />
                    </TouchableOpacity>
                  </View>

                  {/* Title input */}
                  <TextInput
                    value={title}
                    onChangeText={setTitle}
                    placeholder="Tracker title…"
                    placeholderTextColor={colors.textMuted}
                    returnKeyType="done"
                    onSubmitEditing={() => Keyboard.dismiss()}
                    style={[
                      styles.titleInput,
                      {
                        backgroundColor: colors.surface,
                        borderColor: title.length > 0 ? colors.emerald : colors.border,
                        color: colors.text,
                      },
                    ]}
                  />

                  {/* Type */}
                  <Text style={[styles.modalSub, { color: colors.textMuted }]}>Type</Text>
                  <View style={styles.typeGrid}>
                    {TRACKER_TYPES.map(t => {
                      const sel = selType === t.type;
                      return (
                        <TouchableOpacity
                          key={t.type}
                          style={[
                            styles.typeOption,
                            {
                              backgroundColor: sel ? colors.emerald + '18' : colors.surface,
                              borderColor: sel ? colors.emerald : colors.border,
                            },
                          ]}
                          onPress={() => setSelType(t.type)}
                          activeOpacity={0.75}
                        >
                          <View style={[
                            styles.typeIconBox,
                            { backgroundColor: sel ? colors.emerald + '30' : colors.border + '60' },
                          ]}>
                            <Ionicons
                              name={t.icon as keyof typeof Ionicons.glyphMap}
                              size={18}
                              color={sel ? colors.emerald : colors.textMuted}
                            />
                          </View>
                          <View style={styles.typeTextCol}>
                            <Text style={[styles.typeLabel, { color: sel ? colors.emerald : colors.text }]}>
                              {t.label}
                            </Text>
                            <Text style={[styles.typeDesc, { color: colors.textMuted }]} numberOfLines={1}>
                              {t.desc}
                            </Text>
                          </View>
                          {sel && (
                            <Ionicons name="checkmark-circle" size={16} color={colors.emerald} style={styles.typeCheck} />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* Category — wrapped grid, all 5 visible at once */}
                  <Text style={[styles.modalSub, { color: colors.textMuted }]}>Category</Text>
                  <View style={styles.catGrid}>
                    {CATEGORIES.map(c => {
                      const sel = selCat === c;
                      return (
                        <TouchableOpacity
                          key={c}
                          style={[
                            styles.catChip,
                            { backgroundColor: sel ? colors.emerald + '20' : colors.surface, borderColor: sel ? colors.emerald : colors.border },
                          ]}
                          onPress={() => setSelCat(c)}
                        >
                          <Ionicons
                            name={CATEGORY_ICONS[c as Category] as keyof typeof Ionicons.glyphMap}
                            size={12}
                            color={sel ? colors.emerald : colors.textMuted}
                          />
                          <Text style={[styles.catChipText, { color: sel ? colors.emerald : colors.textMuted }]}>
                            {c}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <TouchableOpacity
                    style={{ borderRadius: Radius.lg, overflow: 'hidden' }}
                    onPress={confirmAdd}
                    disabled={!title.trim()}
                  >
                    <LinearGradient
                      colors={!title.trim() ? [Palette.emerald900, Palette.emerald900] : [Palette.emerald400, Palette.emerald700]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={[styles.confirmGradient, { opacity: !title.trim() ? 0.5 : 1 }]}
                    >
                      <Text style={styles.confirmText}>Create Tracker</Text>
                    </LinearGradient>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => { setShowAdd(false); Keyboard.dismiss(); }} style={styles.cancelBtn}>
                    <Text style={[{ fontSize: FontSize.sm, fontWeight: '500' }, { color: colors.textMuted }]}>Cancel</Text>
                  </TouchableOpacity>
                </ScrollView>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingTop: Spacing.lg, paddingBottom: Spacing.md,
  },
  title: { fontSize: FontSize.xl, fontWeight: '800' },
  subtitle: { fontSize: FontSize.sm, marginTop: 2 },
  addBtn: { width: 40, height: 40, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  statsRow: { flexDirection: 'row', gap: Spacing.sm, paddingHorizontal: Spacing.xl, marginBottom: Spacing.md },
  statChip: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingVertical: Spacing.sm, paddingHorizontal: 4,
    borderRadius: Radius.md, borderWidth: 1, gap: 2,
  },
  statTop: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statNum: { fontSize: FontSize.md, fontWeight: '800' },
  statLabel: { fontSize: FontSize.xs, textAlign: 'center' },
  filterWrap: { marginBottom: Spacing.md },
  filterRow: { paddingHorizontal: Spacing.xl, gap: Spacing.sm, alignItems: 'center', paddingVertical: 4 },
  filterChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: Radius.full, borderWidth: 1,
  },
  filterText: { fontSize: FontSize.xs, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: Spacing.xl, gap: Spacing.md },
  empty: { alignItems: 'center', gap: Spacing.base, paddingTop: 48, paddingHorizontal: Spacing.xl },
  emptyIconOuter: {
    width: 88, height: 88, borderRadius: 44,
    borderWidth: 1, borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center',
  },
  emptyIcon: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: FontSize.md, fontWeight: '700', marginTop: Spacing.xs },
  emptySub: { fontSize: FontSize.sm, textAlign: 'center', lineHeight: 20 },
  emptyAction: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: Spacing.xl, paddingVertical: 12,
    borderRadius: Radius.full, marginTop: Spacing.sm,
  },
  emptyActionText: { fontSize: FontSize.sm, fontWeight: '700' },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  modalSheet: {
    borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl,
    borderWidth: 1, overflow: 'hidden', maxHeight: '90%',
  },
  modalContent: { padding: Spacing.xl, gap: Spacing.lg, paddingBottom: 48 },
  handleWrap: { paddingTop: 10, paddingBottom: 4, alignItems: 'center' },
  handle: { width: 40, height: 4, borderRadius: 2 },
  modalHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: FontSize.xl, fontWeight: '800' },
  modalSub: { fontSize: FontSize.xs, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase' },
  titleInput: {
    borderWidth: 1.5, borderRadius: Radius.md, padding: Spacing.md,
    fontSize: FontSize.base, height: 50,
  },
  // Type selector — 2-column wrap
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeOption: {
    flexBasis: '47%', flexGrow: 1, flexShrink: 0,
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingVertical: 12, paddingHorizontal: 12,
    borderRadius: Radius.md, borderWidth: 1.5,
  },
  typeIconBox: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  typeTextCol: { flex: 1, gap: 1 },
  typeLabel: { fontSize: FontSize.sm, fontWeight: '700' },
  typeDesc: { fontSize: 10, lineHeight: 13 },
  typeCheck: { flexShrink: 0 },

  // Category — 3-per-row fixed grid, never overflows
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  catChip: {
    // width: '30%' → exactly 3 per row with 6px gaps; 4th+5th go to row 2
    width: '30%',
    flexGrow: 1,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
    paddingHorizontal: 8, paddingVertical: 9,
    borderRadius: Radius.full, borderWidth: 1,
  },
  catChipText: { fontSize: FontSize.sm, fontWeight: '600' },
  confirmGradient: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 14, borderRadius: Radius.lg,
  },
  confirmText: { fontSize: FontSize.base, fontWeight: '700', color: Palette.bgDeep },
  cancelBtn: { alignItems: 'center', paddingVertical: 4 },

  // Focus Zone banner
  focusBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginHorizontal: Spacing.xl, marginBottom: Spacing.sm,
    paddingHorizontal: Spacing.md, paddingVertical: 10,
    borderRadius: Radius.md, borderWidth: 1,
  },
  focusBannerText: { flex: 1, fontSize: FontSize.sm },
});
