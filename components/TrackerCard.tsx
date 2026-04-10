import { FontSize, Palette, Radius, Spacing } from '@/constants/Theme';
import { useTheme } from '@/context/ThemeContext';
import { useShareToStories } from '@/hooks/useShareToStories';
import { calcProgress } from '@/lib/calcProgress';
import { CATEGORY_COLORS } from '@/lib/presets';
import { ChecklistItem, GoalTracker, TrackerType } from '@/lib/types';
import { notifyTrackerComplete } from '@/services/notificationService';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import ProgressBar from './ui/ProgressBar';

interface Props {
  tracker: GoalTracker;
  onUpdate: (t: GoalTracker) => void;
  onDelete: () => void;
}

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

function calcStreak(dates: string[]): number {
  if (!dates.length) return 0;
  const sorted = [...dates].sort().reverse();
  let streak = 0;
  let check = todayISO();
  for (const d of sorted) {
    if (d === check) {
      streak++;
      const prev = new Date(check);
      prev.setDate(prev.getDate() - 1);
      check = prev.toISOString().split('T')[0];
    } else if (d < check) break;
  }
  return streak;
}

export const TRACKER_TYPE_META: Record<TrackerType, { icon: keyof typeof Ionicons.glyphMap; label: string }> = {
  financial: { icon: 'cash-outline', label: 'Financial' },
  checklist: { icon: 'checkbox-outline', label: 'Checklist' },
  habit: { icon: 'flame-outline', label: 'Habit' },
  units: { icon: 'stats-chart-outline', label: 'Units' },
};

export default function TrackerCard({ tracker, onUpdate, onDelete }: Props) {
  const { colors } = useTheme();
  const [newItem, setNewItem] = useState('');
  const [addingItem, setAddingItem] = useState(false);
  const [editingCurrent, setEditingCurrent] = useState(false);
  const [currentDraft, setCurrentDraft] = useState('');
  const [celebrationMilestone, setCelebrationMilestone] = useState<25 | 50 | 75 | null>(null);

  const progress = calcProgress(tracker);
  const prevProgressRef = useRef(progress);
  const isComplete = progress >= 100;
  const catColor = CATEGORY_COLORS[tracker.category as keyof typeof CATEGORY_COLORS] ?? colors.emerald;
  const typeMeta = TRACKER_TYPE_META[tracker.type];

  // Detect milestone crossings during this session
  useEffect(() => {
    const prev = prevProgressRef.current;
    const curr = progress;
    prevProgressRef.current = curr;
    if (curr <= prev) return;

    // Completion notification (100%)
    if (prev < 100 && curr >= 100) {
      notifyTrackerComplete(tracker.title).catch(console.error);
      return;
    }

    // In-session milestone banners
    for (const m of [25, 50, 75] as const) {
      if (prev < m && curr >= m) {
        setCelebrationMilestone(m);
        break;
      }
    }
  }, [progress]);

  const cardRef = useRef<any>(null);
  const numInputRef = useRef<TextInput>(null);
  const { share, isCapturing } = useShareToStories({ viewRef: cardRef });

  // Guard against the double-fire that happens when the Done button calls save()
  // and the resulting unmount of TextInput triggers onBlur → save() again.
  const savedRef = useRef(false);

  // ── Checklist handlers ──
  const toggleCheckItem = (id: string) => {
    const updated = tracker.checklist?.map(i =>
      i.id === id ? { ...i, completed: !i.completed } : i,
    ) ?? [];
    const done = updated.filter(i => i.completed).length;
    const p = updated.length > 0 ? (done / updated.length) * 100 : 0;
    onUpdate({ ...tracker, checklist: updated, progress: p, completed: p >= 100 });
  };

  const addCheckItem = () => {
    if (!newItem.trim()) return;
    const item: ChecklistItem = { id: Date.now().toString(), text: newItem.trim(), completed: false };
    const updated = [...(tracker.checklist ?? []), item];
    const done = updated.filter(i => i.completed).length;
    const p = updated.length > 0 ? (done / updated.length) * 100 : 0;
    onUpdate({ ...tracker, checklist: updated, progress: p, completed: p >= 100 });
    setNewItem('');
    setAddingItem(false);
    Keyboard.dismiss();
  };

  const removeCheckItem = (id: string) => {
    const updated = (tracker.checklist ?? []).filter(i => i.id !== id);
    const done = updated.filter(i => i.completed).length;
    const p = updated.length > 0 ? (done / updated.length) * 100 : 0;
    onUpdate({ ...tracker, checklist: updated, progress: p, completed: p >= 100 });
  };

  // ── Financial handler ──
  const startEditingAmount = (current: number) => {
    savedRef.current = false;
    setCurrentDraft(String(current));
    setEditingCurrent(true);
    // Ensure focus lands on the input after the re-render
    setTimeout(() => numInputRef.current?.focus(), 50);
  };

  const saveCurrentAmount = () => {
    if (savedRef.current) return;
    savedRef.current = true;
    const val = parseFloat(currentDraft.replace(',', '.')) || 0;
    const financial = { ...(tracker.financial!), current: val };
    const p = financial.target > 0 ? Math.min(100, (val / financial.target) * 100) : 0;
    onUpdate({ ...tracker, financial, progress: p, completed: p >= 100 });
    setEditingCurrent(false);
    Keyboard.dismiss();
  };

  // ── Habit handler ──
  const markHabitToday = () => {
    if (!tracker.habit) return;
    const today = todayISO();
    const alreadyDone = tracker.habit.completedDates.includes(today);
    const completedDates = alreadyDone
      ? tracker.habit.completedDates.filter(d => d !== today)
      : [...tracker.habit.completedDates, today];
    const habit = { ...tracker.habit, completedDates };
    const p = Math.min(100, (completedDates.length / habit.targetDays) * 100);
    onUpdate({ ...tracker, habit, progress: p, completed: p >= 100 });
  };

  // ── Units handler ──
  const saveUnitsAmount = () => {
    if (savedRef.current) return;
    savedRef.current = true;
    const val = parseFloat(currentDraft.replace(',', '.')) || 0;
    const units = { ...(tracker.units!), current: val };
    const p = units.target > 0 ? Math.min(100, (val / units.target) * 100) : 0;
    onUpdate({ ...tracker, units, progress: p, completed: p >= 100 });
    setEditingCurrent(false);
    Keyboard.dismiss();
  };

  return (
    <View style={{ gap: Spacing.sm }}>
      <View
        ref={cardRef}
        collapsable={false}
        style={[
          styles.container,
          { backgroundColor: colors.card, borderColor: colors.border },
          isComplete && { borderColor: Palette.gold + '80' },
        ]}
      >
        {/* Milestone celebration banner */}
        {celebrationMilestone && (
          <MilestoneToast
            milestone={celebrationMilestone}
            onDismiss={() => setCelebrationMilestone(null)}
          />
        )}

        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.typePill, { backgroundColor: catColor + '22' }]}>
            <Ionicons name={typeMeta.icon} size={11} color={catColor} />
            <Text style={[styles.typePillText, { color: catColor }]}>{typeMeta.label}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>{tracker.title}</Text>
            <Text style={[styles.catLabel, { color: catColor }]}>
              {tracker.category}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() =>
              Alert.alert('Delete tracker?', '', [
                { text: 'Delete', style: 'destructive', onPress: onDelete },
                { text: 'Cancel', style: 'cancel' },
              ])
            }
          >
            <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* ── Financial ── */}
        {tracker.type === 'financial' && tracker.financial && (
          <View style={styles.section}>
            {editingCurrent ? (
              // Edit mode: plain View (no touch conflict) + visible Done button
              <View style={[styles.editableRow, { backgroundColor: colors.surface, borderColor: colors.emerald, borderWidth: 1.5 }]}>
                <Ionicons name="cash-outline" size={16} color={colors.emerald} />
                <TextInput
                  ref={numInputRef}
                  value={currentDraft}
                  onChangeText={setCurrentDraft}
                  onBlur={saveCurrentAmount}
                  onSubmitEditing={saveCurrentAmount}
                  keyboardType="decimal-pad"
                  returnKeyType="done"
                  selectTextOnFocus
                  style={[styles.editableInput, { color: colors.text }]}
                />
                <Text style={[styles.editableSuffix, { color: colors.textMuted }]}>
                  / ${tracker.financial.target.toLocaleString()}
                </Text>
                <TouchableOpacity
                  onPress={saveCurrentAmount}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 4 }}
                  style={[styles.doneBtn, { backgroundColor: colors.emerald }]}
                >
                  <Text style={styles.doneBtnText}>Done</Text>
                </TouchableOpacity>
              </View>
            ) : (
              // View mode: tap anywhere to enter edit
              <TouchableOpacity
                style={[styles.editableRow, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() => startEditingAmount(tracker.financial!.current)}
                activeOpacity={0.7}
              >
                <Ionicons name="cash-outline" size={16} color={colors.emerald} />
                <Text style={[styles.editableValue, { color: colors.text }]}>
                  ${tracker.financial.current.toLocaleString()}
                </Text>
                <Text style={[styles.editableSuffix, { color: colors.textMuted }]}>
                  / ${tracker.financial.target.toLocaleString()}
                </Text>
                <Ionicons name="pencil" size={12} color={colors.textMuted} style={{ marginLeft: 'auto' }} />
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* ── Checklist ── */}
        {tracker.type === 'checklist' && (
          <View style={styles.section}>
            {(tracker.checklist ?? []).map(item => (
              <View key={item.id} style={styles.checkRow}>
                <TouchableOpacity
                  style={[
                    styles.checkbox,
                    {
                      backgroundColor: item.completed ? colors.emerald : 'transparent',
                      borderColor: item.completed ? colors.emerald : colors.border,
                    },
                  ]}
                  onPress={() => toggleCheckItem(item.id)}
                >
                  {item.completed && <Ionicons name="checkmark" size={12} color={Palette.bgDeep} />}
                </TouchableOpacity>
                <Text
                  style={[
                    styles.checkText,
                    {
                      color: item.completed ? colors.textMuted : colors.text,
                      textDecorationLine: item.completed ? 'line-through' : 'none',
                      flex: 1,
                    },
                  ]}
                >
                  {item.text}
                </Text>
                <TouchableOpacity onPress={() => removeCheckItem(item.id)}>
                  <Ionicons name="close" size={14} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            ))}
            {addingItem ? (
              <View style={[styles.newItemRow, { backgroundColor: colors.surface, borderColor: colors.emerald }]}>
                <TextInput
                  value={newItem}
                  onChangeText={setNewItem}
                  onBlur={() => { if (!newItem.trim()) setAddingItem(false); }}
                  onSubmitEditing={addCheckItem}
                  placeholder="New item…"
                  placeholderTextColor={colors.textMuted}
                  returnKeyType="done"
                  autoFocus
                  style={[styles.newItemInput, { color: colors.text }]}
                />
                <TouchableOpacity
                  onPress={addCheckItem}
                  disabled={!newItem.trim()}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 4 }}
                  style={[styles.doneBtn, { backgroundColor: newItem.trim() ? colors.emerald : colors.border }]}
                >
                  <Text style={styles.doneBtnText}>Add</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.addItemBtn} onPress={() => setAddingItem(true)}>
                <Ionicons name="add-circle-outline" size={16} color={colors.emerald} />
                <Text style={[styles.addItemText, { color: colors.emerald }]}>Add item</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* ── Habit ── */}
        {tracker.type === 'habit' && tracker.habit && (() => {
          const todayDone = tracker.habit.completedDates.includes(todayISO());
          const streak = calcStreak(tracker.habit.completedDates);
          return (
            <View style={styles.section}>
              {/* Stats row */}
              <View style={styles.habitStats}>
                <View style={[styles.streakBadge, { backgroundColor: Palette.gold + '22' }]}>
                  <Ionicons name="flame" size={14} color={Palette.gold} />
                  <Text style={[styles.streakText, { color: Palette.gold }]}>{streak} day streak</Text>
                </View>
                <View style={styles.habitMeta}>
                  <Text style={[styles.habitMetaText, { color: colors.textMuted }]}>
                    {tracker.habit.frequency.charAt(0).toUpperCase() + tracker.habit.frequency.slice(1)}
                  </Text>
                  <Text style={[styles.habitMetaText, { color: colors.textMuted }]}>·</Text>
                  <Text style={[styles.habitMetaText, { color: colors.textMuted }]}>
                    {tracker.habit.completedDates.length}/{tracker.habit.targetDays} days
                  </Text>
                </View>
              </View>
              {/* Mark today button */}
              <TouchableOpacity
                style={[
                  styles.markTodayBtn,
                  {
                    backgroundColor: todayDone ? colors.emerald + '1A' : colors.emerald,
                    borderColor: colors.emerald,
                  },
                ]}
                onPress={markHabitToday}
              >
                <Ionicons
                  name={todayDone ? 'checkmark-circle' : 'checkmark-circle-outline'}
                  size={18}
                  color={todayDone ? colors.emerald : Palette.bgDeep}
                />
                <Text style={[styles.markTodayText, { color: todayDone ? colors.emerald : Palette.bgDeep }]}>
                  {todayDone ? 'Completed today ✓' : 'Mark today as done'}
                </Text>
              </TouchableOpacity>
            </View>
          );
        })()}

        {/* ── Units ── */}
        {tracker.type === 'units' && tracker.units && (
          <View style={styles.section}>
            {editingCurrent ? (
              <View style={[styles.editableRow, { backgroundColor: colors.surface, borderColor: colors.emerald, borderWidth: 1.5 }]}>
                <Ionicons name="stats-chart-outline" size={16} color={colors.emerald} />
                <TextInput
                  ref={numInputRef}
                  value={currentDraft}
                  onChangeText={setCurrentDraft}
                  onBlur={saveUnitsAmount}
                  onSubmitEditing={saveUnitsAmount}
                  keyboardType="decimal-pad"
                  returnKeyType="done"
                  selectTextOnFocus
                  style={[styles.editableInput, { color: colors.text }]}
                />
                <Text style={[styles.editableSuffix, { color: colors.textMuted }]}>
                  / {tracker.units.target.toLocaleString()} {tracker.units.unit}
                </Text>
                <TouchableOpacity
                  onPress={saveUnitsAmount}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 4 }}
                  style={[styles.doneBtn, { backgroundColor: colors.emerald }]}
                >
                  <Text style={styles.doneBtnText}>Done</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.editableRow, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() => startEditingAmount(tracker.units!.current)}
                activeOpacity={0.7}
              >
                <Ionicons name="stats-chart-outline" size={16} color={colors.emerald} />
                <Text style={[styles.editableValue, { color: colors.text }]}>
                  {tracker.units.current.toLocaleString()}
                </Text>
                <Text style={[styles.editableSuffix, { color: colors.textMuted }]}>
                  / {tracker.units.target.toLocaleString()} {tracker.units.unit}
                </Text>
                <Ionicons name="pencil" size={12} color={colors.textMuted} style={{ marginLeft: 'auto' }} />
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Progress */}
        <View style={styles.progressSection}>
          <View style={styles.progressRow}>
            <Text style={[styles.progressLabel, { color: colors.textMuted }]}>Progress</Text>
            <Text style={[styles.progressPct, { color: isComplete ? Palette.gold : catColor }]}>
              {Math.round(progress)}%
            </Text>
          </View>
          <ProgressBar
            progress={progress}
            height={6}
            gradientColors={isComplete ? [Palette.gold, Palette.goldDark] : [catColor + 'CC', catColor]}
          />
        </View>

        {isComplete && (
          <View style={[styles.completeBadge, { backgroundColor: Palette.gold + '22', borderColor: Palette.gold + '66' }]}>
            <Ionicons name="trophy" size={14} color={Palette.gold} />
            <Text style={[styles.completeText, { color: Palette.gold }]}>Goal Achieved!</Text>
          </View>
        )}
      </View>

      {/* Share to Instagram Button (Only visible when completed and not capturing) */}
      {isComplete && (
        <TouchableOpacity
          style={[styles.shareBtn, { backgroundColor: colors.surface, borderColor: Palette.gold + '88' }]}
          onPress={share}
          disabled={isCapturing}
        >
          <Ionicons name="logo-instagram" size={18} color={Palette.gold} />
          <Text style={[styles.shareBtnText, { color: Palette.gold }]}>
            {isCapturing ? 'Preparing story...' : 'Share Success to IG Stories'}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Milestone Toast ──────────────────────────────────────────────────────────

function MilestoneToast({ milestone, onDismiss }: { milestone: 25 | 50 | 75; onDismiss: () => void }) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(-8);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 250 });
    translateY.value = withSpring(0, { damping: 14, stiffness: 180 });
    const t = setTimeout(() => {
      opacity.value = withTiming(0, { duration: 300 });
      translateY.value = withTiming(-8, { duration: 300 });
      setTimeout(onDismiss, 310);
    }, 1800);
    return () => clearTimeout(t);
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const labels: Record<number, string> = { 25: 'Quarter way there!', 50: 'Halfway there!', 75: 'Almost done!' };

  return (
    <Animated.View style={[mts.banner, style]}>
      <Ionicons name="trending-up" size={13} color={Palette.bgDeep} />
      <Text style={mts.text}>{milestone}% — {labels[milestone]}</Text>
    </Animated.View>
  );
}

const mts = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Palette.emerald500,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
  },
  text: { fontSize: FontSize.xs, fontWeight: '700', color: Palette.bgDeep },
});

// ─── Card styles ──────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    borderRadius: Radius.lg, borderWidth: 1,
    padding: Spacing.base, gap: Spacing.md,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  typePill: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    paddingHorizontal: 7, paddingVertical: 3, borderRadius: Radius.full,
    marginTop: 2,
  },
  typePillText: { fontSize: 9, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  title: { fontSize: FontSize.base, fontWeight: '700' },
  catLabel: { fontSize: FontSize.xs, fontWeight: '500', marginTop: 2 },
  section: { gap: 8 },

  // Financial / Units shared
  editableRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingVertical: 10, paddingHorizontal: Spacing.sm,
    borderRadius: Radius.sm, borderWidth: 1,
  },
  editableValue: { fontSize: FontSize.md, fontWeight: '700' },
  editableInput: { fontSize: FontSize.md, fontWeight: '700', flex: 1, paddingVertical: 0 },
  editableSuffix: { fontSize: FontSize.sm, flexShrink: 1 },

  // Done button — shown in edit mode for financial, units, and checklist
  doneBtn: {
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: Radius.full, flexShrink: 0,
  },
  doneBtnText: { fontSize: FontSize.xs, fontWeight: '800', color: '#0B1512' },

  // Checklist
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkbox: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  checkText: { fontSize: FontSize.sm },
  newItemRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingVertical: 8, paddingLeft: 10, paddingRight: 6,
    borderRadius: Radius.sm, borderWidth: 1.5,
  },
  newItemInput: { flex: 1, fontSize: FontSize.sm, paddingVertical: 0 },
  addItemBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  addItemText: { fontSize: FontSize.sm, fontWeight: '500' },

  // Habit
  habitStats: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  streakBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full,
  },
  streakText: { fontSize: FontSize.xs, fontWeight: '700' },
  habitMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  habitMetaText: { fontSize: FontSize.xs },
  markTodayBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 11, borderRadius: Radius.md, borderWidth: 1,
  },
  markTodayText: { fontSize: FontSize.sm, fontWeight: '700' },

  // Progress
  progressSection: { gap: 6 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between' },
  progressLabel: { fontSize: FontSize.xs },
  progressPct: { fontSize: FontSize.sm, fontWeight: '700' },

  completeBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    padding: 8, borderRadius: Radius.sm, borderWidth: 1, alignSelf: 'flex-start',
  },
  completeText: { fontSize: FontSize.xs, fontWeight: '600' },

  // Instagram Share Button
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: 12,
    borderRadius: Radius.md,
    borderWidth: 1.5,
  },
  shareBtnText: {
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
});
