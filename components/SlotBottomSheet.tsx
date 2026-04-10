import AIModal from '@/components/AIModal';
import SuccessOverlay from '@/components/SuccessOverlay';
import ProgressBar from '@/components/ui/ProgressBar';
import { FontSize, Palette, Radius, Spacing } from '@/constants/Theme';
import { useTheme } from '@/context/ThemeContext';
import {
  Category,
  ChecklistItem,
  GoalTracker,
  TrackerInitData,
  TrackerType,
  VisionSlot,
} from '@/lib/types';
import { Ionicons } from '@expo/vector-icons';
import type { BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from '@gorhom/bottom-sheet';
import * as ImagePicker from 'expo-image-picker';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

interface Props {
  slot: VisionSlot | null;
  slotIndex: number;
  linkedTracker?: GoalTracker;
  boardCategory: Category;
  sheetRef: React.RefObject<BottomSheet | null>;
  onUpdateSlot: (index: number, partial: Partial<VisionSlot>) => void;
  onImageSet: (slotIndex: number, uri: string, prompt?: string) => void;
  onAddTracker: (
    title: string,
    category: Category,
    type: TrackerType,
    slotId: string,
    init?: TrackerInitData,
  ) => void;
  onUpdateTracker: (t: GoalTracker) => void;
  onDeleteTracker: (id: string) => void;
}

// ─── Type option metadata ─────────────────────────────────────────────────────

const TYPE_OPTIONS: {
  type: TrackerType;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  description: string;
}[] = [
    { type: 'financial', icon: 'cash-outline', label: 'Financial', description: 'Track savings / spending' },
    { type: 'checklist', icon: 'checkbox-outline', label: 'Checklist', description: 'Task list with checkboxes' },
    { type: 'habit', icon: 'flame-outline', label: 'Habit', description: 'Daily / weekly streaks' },
    { type: 'units', icon: 'stats-chart-outline', label: 'Units', description: 'Track any number (km, pages…)' },
  ];

// ─── Helper ───────────────────────────────────────────────────────────────────

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

function calcStreak(dates: string[]): number {
  if (!dates.length) return 0;
  const sorted = [...dates].sort().reverse();
  const today = todayISO();
  let streak = 0;
  let check = today;
  for (const d of sorted) {
    if (d === check) {
      streak++;
      const prev = new Date(check);
      prev.setDate(prev.getDate() - 1);
      check = prev.toISOString().split('T')[0];
    } else if (d < check) {
      break;
    }
  }
  return streak;
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function SlotBottomSheet({
  slot,
  slotIndex,
  linkedTracker,
  boardCategory,
  sheetRef,
  onUpdateSlot,
  onImageSet,
  onAddTracker,
  onUpdateTracker,
  onDeleteTracker,
}: Props) {
  const { colors } = useTheme();
  const snapPoints = useMemo(() => ['50%', '92%'], []);

  // Image picker / AI
  const [showAI, setShowAI] = useState(false);

  // Tracker creation form state
  const [addingTracker, setAddingTracker] = useState(false);
  const [trackerTitle, setTrackerTitle] = useState('');
  const [trackerType, setTrackerType] = useState<TrackerType>('checklist');

  // Financial
  const [goalAmount, setGoalAmount] = useState('1000');
  const [currentSavings, setCurrentSavings] = useState('0');

  // Checklist
  const [checklistItems, setChecklistItems] = useState<string[]>([]);
  const [newCheckItem, setNewCheckItem] = useState('');

  // Habit
  const [habitFreq, setHabitFreq] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [habitTarget, setHabitTarget] = useState('30');

  // Units
  const [unitName, setUnitName] = useState('');
  const [unitTarget, setUnitTarget] = useState('100');
  const [unitCurrent, setUnitCurrent] = useState('0');

  // Inline tracker editing
  const [editingAmount, setEditingAmount] = useState(false);
  const [currentAmount, setCurrentAmount] = useState('');

  const resetForm = () => {
    setTrackerTitle('');
    setTrackerType('checklist');
    setGoalAmount('1000');
    setCurrentSavings('0');
    setChecklistItems([]);
    setNewCheckItem('');
    setHabitFreq('daily');
    setHabitTarget('30');
    setUnitName('');
    setUnitTarget('100');
    setUnitCurrent('0');
  };

  useEffect(() => {
    setAddingTracker(false);
    setEditingAmount(false);
    resetForm();
  }, [slotIndex]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.5} />
    ),
    [],
  );

  // ─── Gallery picker ───────────────────────────────────────────────────────

  const pickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow photo library access in Settings.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]) {
      onImageSet(slotIndex, result.assets[0].uri);
      sheetRef.current?.close();
    }
  };

  // ─── Tracker creation ─────────────────────────────────────────────────────

  const addChecklistItem = () => {
    if (!newCheckItem.trim()) return;
    setChecklistItems(prev => [...prev, newCheckItem.trim()]);
    setNewCheckItem('');
  };

  const removeChecklistItem = (idx: number) => {
    setChecklistItems(prev => prev.filter((_, i) => i !== idx));
  };

  const confirmAddTracker = () => {
    if (!trackerTitle.trim() || !slot) return;

    let init: TrackerInitData = {};

    if (trackerType === 'financial') {
      init.financial = {
        current: parseFloat(currentSavings) || 0,
        target: parseFloat(goalAmount) || 1000,
        label: 'Goal',
      };
    } else if (trackerType === 'checklist') {
      init.checklist = checklistItems.map((text, i) => ({
        id: `${Date.now()}-${i}`,
        text,
        completed: false,
      }));
    } else if (trackerType === 'habit') {
      init.habit = {
        frequency: habitFreq,
        targetDays: parseInt(habitTarget) || 30,
        completedDates: [],
      };
    } else if (trackerType === 'units') {
      init.units = {
        current: parseFloat(unitCurrent) || 0,
        target: parseFloat(unitTarget) || 100,
        unit: unitName.trim() || 'units',
      };
    }

    onAddTracker(trackerTitle.trim(), boardCategory, trackerType, slot.id, init);
    resetForm();
    setAddingTracker(false);
  };

  // ─── Live tracker interactions ────────────────────────────────────────────

  const toggleCheckItem = (item: ChecklistItem) => {
    if (!linkedTracker?.checklist) return;
    const updated = linkedTracker.checklist.map(ci =>
      ci.id === item.id ? { ...ci, completed: !ci.completed } : ci,
    );
    const done = updated.filter(c => c.completed).length;
    const progress = updated.length > 0 ? (done / updated.length) * 100 : 0;
    onUpdateTracker({ ...linkedTracker, checklist: updated, progress, completed: progress >= 100 });
  };

  const saveFinancialAmount = () => {
    if (!linkedTracker?.financial) return;
    const val = parseFloat(currentAmount) || 0;
    const financial = { ...linkedTracker.financial, current: val };
    const progress = financial.target > 0 ? (val / financial.target) * 100 : 0;
    onUpdateTracker({ ...linkedTracker, financial, progress, completed: progress >= 100 });
    setEditingAmount(false);
  };

  const markHabitToday = () => {
    if (!linkedTracker?.habit) return;
    const today = todayISO();
    const alreadyDone = linkedTracker.habit.completedDates.includes(today);
    let completedDates: string[];
    if (alreadyDone) {
      completedDates = linkedTracker.habit.completedDates.filter(d => d !== today);
    } else {
      completedDates = [...linkedTracker.habit.completedDates, today];
    }
    const habit = { ...linkedTracker.habit, completedDates };
    const progress = Math.min(100, (completedDates.length / habit.targetDays) * 100);
    onUpdateTracker({ ...linkedTracker, habit, progress, completed: progress >= 100 });
  };

  const saveUnitsAmount = (val: string) => {
    if (!linkedTracker?.units) return;
    const current = parseFloat(val) || 0;
    const units = { ...linkedTracker.units, current };
    const progress = units.target > 0 ? Math.min(100, (current / units.target) * 100) : 0;
    onUpdateTracker({ ...linkedTracker, units, progress, completed: progress >= 100 });
    setEditingAmount(false);
  };

  if (!slot) return null;

  const hasImage = !!slot.imageUri;
  const isComplete = linkedTracker ? linkedTracker.progress >= 100 : false;

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <>
      <BottomSheet
        ref={sheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: colors.card }}
        handleIndicatorStyle={{ backgroundColor: colors.border, width: 36 }}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
        android_keyboardInputMode="adjustResize"
      >
        <BottomSheetScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >

          {/* ════ EMPTY SLOT: Add Image ════ */}
          {!hasImage && (
            <>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>Add Image</Text>

              {/* Gallery is primary — the fastest path to a filled slot */}
              <TouchableOpacity
                style={[styles.bigBtn, { backgroundColor: colors.emerald }]}
                onPress={pickFromGallery}
                activeOpacity={0.85}
              >
                <Ionicons name="image-outline" size={22} color={Palette.bgDeep} />
                <Text style={[styles.bigBtnText, { color: Palette.bgDeep }]}>Choose from Gallery</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.bigBtn, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }]}
                onPress={() => setShowAI(true)}
                activeOpacity={0.85}
              >
                <Ionicons name="sparkles-outline" size={22} color={colors.emerald} />
                <Text style={[styles.bigBtnText, { color: colors.text }]}>Generate with AI</Text>
              </TouchableOpacity>
            </>
          )}

          {/* ════ FILLED SLOT: Goal Details ════ */}
          {hasImage && (
            <>
              {/* Image preview */}
              <View style={styles.previewWrap}>
                <Image source={{ uri: slot.imageUri }} style={styles.previewImg} resizeMode="cover" />
                <SuccessOverlay visible={isComplete} />
                {isComplete && (
                  <View style={styles.completeBadge}>
                    <Ionicons name="checkmark-circle" size={20} color={Palette.gold} />
                    <Text style={[styles.completeLabel, { color: Palette.gold }]}>Achieved!</Text>
                  </View>
                )}
              </View>

              {/* Tracker — primary action when filled (most valuable interaction) */}
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Goal Tracker</Text>

                {linkedTracker ? (
                  <LinkedTrackerView
                    tracker={linkedTracker}
                    isComplete={isComplete}
                    colors={colors}
                    editingAmount={editingAmount}
                    currentAmount={currentAmount}
                    setCurrentAmount={setCurrentAmount}
                    setEditingAmount={setEditingAmount}
                    saveFinancialAmount={saveFinancialAmount}
                    saveUnitsAmount={saveUnitsAmount}
                    toggleCheckItem={toggleCheckItem}
                    markHabitToday={markHabitToday}
                    onDelete={() =>
                      Alert.alert('Remove tracker?', '', [
                        { text: 'Remove', style: 'destructive', onPress: () => onDeleteTracker(linkedTracker.id) },
                        { text: 'Cancel', style: 'cancel' },
                      ])
                    }
                  />
                ) : addingTracker ? (
                  <TrackerCreatorForm
                    title={trackerTitle}
                    setTitle={setTrackerTitle}
                    trackerType={trackerType}
                    setTrackerType={setTrackerType}
                    goalAmount={goalAmount}
                    setGoalAmount={setGoalAmount}
                    currentSavings={currentSavings}
                    setCurrentSavings={setCurrentSavings}
                    checklistItems={checklistItems}
                    newCheckItem={newCheckItem}
                    setNewCheckItem={setNewCheckItem}
                    addChecklistItem={addChecklistItem}
                    removeChecklistItem={removeChecklistItem}
                    habitFreq={habitFreq}
                    setHabitFreq={setHabitFreq}
                    habitTarget={habitTarget}
                    setHabitTarget={setHabitTarget}
                    unitName={unitName}
                    setUnitName={setUnitName}
                    unitTarget={unitTarget}
                    setUnitTarget={setUnitTarget}
                    unitCurrent={unitCurrent}
                    setUnitCurrent={setUnitCurrent}
                    onConfirm={confirmAddTracker}
                    onCancel={() => { resetForm(); setAddingTracker(false); }}
                    colors={colors}
                  />
                ) : (
                  <TouchableOpacity
                    style={[styles.dashedAddRow, { borderColor: colors.border, backgroundColor: colors.surface }]}
                    onPress={() => setAddingTracker(true)}
                  >
                    <Ionicons name="add-circle-outline" size={18} color={colors.emerald} />
                    <Text style={[styles.dashedAddText, { color: colors.emerald }]}>Link a Goal Tracker</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Note — secondary, below the tracker */}
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Note</Text>
                <TextInput
                  value={slot.note ?? ''}
                  onChangeText={text => onUpdateSlot(slotIndex, { note: text || undefined })}
                  multiline
                  placeholder="Write a note for this goal…"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.noteEdit,
                    { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
                  ]}
                />
              </View>

              {/* Photo actions — tertiary, at the bottom */}
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Photo</Text>
                <View style={styles.photoRow}>
                  <TouchableOpacity
                    style={[styles.photoBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    onPress={pickFromGallery}
                  >
                    <Ionicons name="image-outline" size={18} color={colors.emerald} />
                    <Text style={[styles.photoBtnText, { color: colors.text }]}>Gallery</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.photoBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    onPress={() => setShowAI(true)}
                  >
                    <Ionicons name="sparkles-outline" size={18} color={colors.emerald} />
                    <Text style={[styles.photoBtnText, { color: colors.text }]}>AI Generate</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.photoBtn, { backgroundColor: Palette.error + '12', borderColor: Palette.error + '44' }]}
                    onPress={() =>
                      Alert.alert('Remove photo?', '', [
                        { text: 'Remove', style: 'destructive', onPress: () => onUpdateSlot(slotIndex, { imageUri: undefined }) },
                        { text: 'Cancel', style: 'cancel' },
                      ])
                    }
                  >
                    <Ionicons name="trash-outline" size={18} color={Palette.error} />
                  </TouchableOpacity>
                </View>
              </View>
            </>
          )}
        </BottomSheetScrollView>
      </BottomSheet>

      <AIModal
        visible={showAI}
        onClose={() => setShowAI(false)}
        onSelectImage={(uri, prompt) => {
          onImageSet(slotIndex, uri, prompt);
          setShowAI(false);
          sheetRef.current?.close();
        }}
        initialPrompt={slot?.aiPrompt ?? ''}
        category={boardCategory}
      />
    </>
  );
}

// ─── Linked tracker view (interactive) ────────────────────────────────────────

interface LinkedTrackerViewProps {
  tracker: GoalTracker;
  isComplete: boolean;
  colors: ReturnType<typeof import('@/context/ThemeContext').useTheme>['colors'];
  editingAmount: boolean;
  currentAmount: string;
  setCurrentAmount: (v: string) => void;
  setEditingAmount: (v: boolean) => void;
  saveFinancialAmount: () => void;
  saveUnitsAmount: (val: string) => void;
  toggleCheckItem: (item: ChecklistItem) => void;
  markHabitToday: () => void;
  onDelete: () => void;
}

function LinkedTrackerView({
  tracker, isComplete, colors,
  editingAmount, currentAmount, setCurrentAmount, setEditingAmount,
  saveFinancialAmount, saveUnitsAmount,
  toggleCheckItem, markHabitToday, onDelete,
}: LinkedTrackerViewProps) {
  const typeIcon: Record<TrackerType, keyof typeof Ionicons.glyphMap> = {
    financial: 'cash-outline',
    checklist: 'checkbox-outline',
    habit: 'flame-outline',
    units: 'stats-chart-outline',
  };

  return (
    <View style={[lts.box, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {/* Header row */}
      <View style={lts.topRow}>
        <View style={[lts.typePill, { backgroundColor: colors.emerald + '22' }]}>
          <Ionicons name={typeIcon[tracker.type]} size={12} color={colors.emerald} />
          <Text style={[lts.typePillText, { color: colors.emerald }]}>{tracker.type}</Text>
        </View>
        <Text style={[lts.name, { color: colors.text }]} numberOfLines={1}>{tracker.title}</Text>
        <TouchableOpacity onPress={onDelete}>
          <Ionicons name="close-circle-outline" size={18} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Progress bar */}
      <ProgressBar
        progress={tracker.progress}
        height={5}
        gradientColors={isComplete ? [Palette.gold, Palette.goldDark] : [Palette.emerald400, Palette.emerald700]}
      />
      <Text style={[lts.pct, { color: isComplete ? Palette.gold : colors.emerald }]}>
        {Math.round(tracker.progress)}%
      </Text>

      {/* ── Financial ── */}
      {tracker.type === 'financial' && tracker.financial && (
        <TouchableOpacity
          style={[lts.financialRow, { borderColor: colors.border }]}
          onPress={() => { setCurrentAmount(String(tracker.financial!.current)); setEditingAmount(true); }}
        >
          {editingAmount ? (
            <TextInput
              value={currentAmount}
              onChangeText={setCurrentAmount}
              onBlur={saveFinancialAmount}
              onSubmitEditing={saveFinancialAmount}
              keyboardType="numeric"
              autoFocus
              style={[lts.amountInput, { color: colors.text }]}
            />
          ) : (
            <Text style={[lts.amountText, { color: colors.text }]}>
              ${tracker.financial.current.toLocaleString()}
            </Text>
          )}
          <Text style={[lts.amountTarget, { color: colors.textMuted }]}>
            / ${tracker.financial.target.toLocaleString()}
          </Text>
          <Ionicons name="pencil" size={12} color={colors.textMuted} style={{ marginLeft: 'auto' }} />
        </TouchableOpacity>
      )}

      {/* ── Checklist ── */}
      {tracker.type === 'checklist' && (tracker.checklist ?? []).map(item => (
        <TouchableOpacity key={item.id} style={lts.checkRow} onPress={() => toggleCheckItem(item)} activeOpacity={0.7}>
          <View style={[lts.checkbox, {
            backgroundColor: item.completed ? colors.emerald : 'transparent',
            borderColor: item.completed ? colors.emerald : colors.border,
          }]}>
            {item.completed && <Ionicons name="checkmark" size={11} color={Palette.bgDeep} />}
          </View>
          <Text style={[lts.checkLabel, {
            color: item.completed ? colors.textMuted : colors.text,
            textDecorationLine: item.completed ? 'line-through' : 'none',
          }]}>{item.text}</Text>
        </TouchableOpacity>
      ))}

      {/* ── Habit ── */}
      {tracker.type === 'habit' && tracker.habit && (() => {
        const todayDone = tracker.habit.completedDates.includes(todayISO());
        const streak = calcStreak(tracker.habit.completedDates);
        return (
          <View style={lts.habitWrap}>
            <View style={lts.habitRow}>
              <View style={[lts.streakBadge, { backgroundColor: Palette.gold + '22' }]}>
                <Ionicons name="flame" size={14} color={Palette.gold} />
                <Text style={[lts.streakText, { color: Palette.gold }]}>{streak} day streak</Text>
              </View>
              <Text style={[lts.habitFreq, { color: colors.textMuted }]}>
                {tracker.habit.frequency} · {tracker.habit.completedDates.length}/{tracker.habit.targetDays} days
              </Text>
            </View>
            <TouchableOpacity
              style={[
                lts.markBtn,
                { backgroundColor: todayDone ? colors.emerald + '22' : colors.emerald, borderColor: colors.emerald },
              ]}
              onPress={markHabitToday}
            >
              <Ionicons
                name={todayDone ? 'checkmark-circle' : 'checkmark-circle-outline'}
                size={18}
                color={todayDone ? colors.emerald : Palette.bgDeep}
              />
              <Text style={[lts.markBtnText, { color: todayDone ? colors.emerald : Palette.bgDeep }]}>
                {todayDone ? 'Done today ✓' : 'Mark today as done'}
              </Text>
            </TouchableOpacity>
          </View>
        );
      })()}

      {/* ── Units ── */}
      {tracker.type === 'units' && tracker.units && (
        <TouchableOpacity
          style={[lts.financialRow, { borderColor: colors.border }]}
          onPress={() => { setCurrentAmount(String(tracker.units!.current)); setEditingAmount(true); }}
        >
          {editingAmount ? (
            <TextInput
              value={currentAmount}
              onChangeText={setCurrentAmount}
              onBlur={() => saveUnitsAmount(currentAmount)}
              onSubmitEditing={() => saveUnitsAmount(currentAmount)}
              keyboardType="numeric"
              autoFocus
              style={[lts.amountInput, { color: colors.text }]}
            />
          ) : (
            <Text style={[lts.amountText, { color: colors.text }]}>
              {tracker.units.current.toLocaleString()}
            </Text>
          )}
          <Text style={[lts.amountTarget, { color: colors.textMuted }]}>
            / {tracker.units.target.toLocaleString()} {tracker.units.unit}
          </Text>
          <Ionicons name="pencil" size={12} color={colors.textMuted} style={{ marginLeft: 'auto' }} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const lts = StyleSheet.create({
  box: { borderRadius: Radius.md, borderWidth: 1, padding: Spacing.md, gap: 10 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  typePill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full,
  },
  typePillText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  name: { flex: 1, fontSize: FontSize.sm, fontWeight: '700' },
  pct: { fontSize: FontSize.xs, fontWeight: '700', textAlign: 'right' },
  financialRow: { flexDirection: 'row', alignItems: 'center', gap: 6, borderTopWidth: 1, paddingTop: 8 },
  amountText: { fontSize: FontSize.md, fontWeight: '700' },
  amountInput: { fontSize: FontSize.md, fontWeight: '700', flex: 1 },
  amountTarget: { fontSize: FontSize.sm },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkbox: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  checkLabel: { fontSize: FontSize.sm, flex: 1 },
  habitWrap: { gap: 10 },
  habitRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  streakBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full },
  streakText: { fontSize: FontSize.xs, fontWeight: '700' },
  habitFreq: { fontSize: FontSize.xs },
  markBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 12, borderRadius: Radius.md, borderWidth: 1,
  },
  markBtnText: { fontSize: FontSize.sm, fontWeight: '700' },
});

// ─── Tracker Creator Form ─────────────────────────────────────────────────────

interface CreatorFormProps {
  title: string; setTitle: (v: string) => void;
  trackerType: TrackerType; setTrackerType: (t: TrackerType) => void;
  goalAmount: string; setGoalAmount: (v: string) => void;
  currentSavings: string; setCurrentSavings: (v: string) => void;
  checklistItems: string[];
  newCheckItem: string; setNewCheckItem: (v: string) => void;
  addChecklistItem: () => void;
  removeChecklistItem: (idx: number) => void;
  habitFreq: 'daily' | 'weekly' | 'monthly'; setHabitFreq: (v: 'daily' | 'weekly' | 'monthly') => void;
  habitTarget: string; setHabitTarget: (v: string) => void;
  unitName: string; setUnitName: (v: string) => void;
  unitTarget: string; setUnitTarget: (v: string) => void;
  unitCurrent: string; setUnitCurrent: (v: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
  colors: ReturnType<typeof import('@/context/ThemeContext').useTheme>['colors'];
}

function TrackerCreatorForm({
  title, setTitle,
  trackerType, setTrackerType,
  goalAmount, setGoalAmount,
  currentSavings, setCurrentSavings,
  checklistItems, newCheckItem, setNewCheckItem, addChecklistItem, removeChecklistItem,
  habitFreq, setHabitFreq, habitTarget, setHabitTarget,
  unitName, setUnitName, unitTarget, setUnitTarget, unitCurrent, setUnitCurrent,
  onConfirm, onCancel, colors,
}: CreatorFormProps) {
  return (
    <View style={[cfs.container, { backgroundColor: colors.surface, borderColor: colors.border }]}>

      {/* Name */}
      <TextInput
        value={title}
        onChangeText={setTitle}
        placeholder="Tracker name…"
        placeholderTextColor={colors.textMuted}
        autoFocus
        style={[cfs.nameInput, { color: colors.text, borderBottomColor: colors.emerald }]}
      />

      {/* Type selector — 2×2 grid */}
      <View style={cfs.typeGrid}>
        {TYPE_OPTIONS.map(opt => {
          const sel = trackerType === opt.type;
          return (
            <TouchableOpacity
              key={opt.type}
              style={[
                cfs.typeCard,
                {
                  backgroundColor: sel ? colors.emerald + '18' : colors.card,
                  borderColor: sel ? colors.emerald : colors.border,
                },
              ]}
              onPress={() => setTrackerType(opt.type)}
              activeOpacity={0.8}
            >
              <View style={[cfs.typeIconWrap, { backgroundColor: sel ? colors.emerald : colors.surface }]}>
                <Ionicons name={opt.icon} size={18} color={sel ? Palette.bgDeep : colors.textMuted} />
              </View>
              <Text style={[cfs.typeLabel, { color: sel ? colors.emerald : colors.text }]}>{opt.label}</Text>
              <Text style={[cfs.typeDesc, { color: colors.textMuted }]} numberOfLines={2}>{opt.description}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Conditional fields */}

      {/* ── Financial ── */}
      {trackerType === 'financial' && (
        <View style={cfs.fields}>
          <View style={cfs.fieldRow}>
            <Text style={[cfs.fieldLabel, { color: colors.textMuted }]}>Goal Amount ($)</Text>
            <TextInput
              value={goalAmount}
              onChangeText={setGoalAmount}
              keyboardType="numeric"
              placeholder="1000"
              placeholderTextColor={colors.textMuted}
              style={[cfs.fieldInput, { color: colors.text, borderColor: colors.border }]}
            />
          </View>
          <View style={cfs.fieldRow}>
            <Text style={[cfs.fieldLabel, { color: colors.textMuted }]}>Current Savings ($)</Text>
            <TextInput
              value={currentSavings}
              onChangeText={setCurrentSavings}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor={colors.textMuted}
              style={[cfs.fieldInput, { color: colors.text, borderColor: colors.border }]}
            />
          </View>
        </View>
      )}

      {/* ── Checklist ── */}
      {trackerType === 'checklist' && (
        <View style={cfs.fields}>
          {checklistItems.map((item, idx) => (
            <View key={idx} style={cfs.checkItemRow}>
              <View style={[cfs.checkDot, { borderColor: colors.border }]} />
              <Text style={[cfs.checkItemText, { color: colors.text, flex: 1 }]}>{item}</Text>
              <TouchableOpacity onPress={() => removeChecklistItem(idx)}>
                <Ionicons name="close" size={14} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          ))}
          <View style={cfs.checkItemRow}>
            <TextInput
              value={newCheckItem}
              onChangeText={setNewCheckItem}
              onSubmitEditing={addChecklistItem}
              placeholder="Add a task…"
              placeholderTextColor={colors.textMuted}
              style={[cfs.addTaskInput, { color: colors.text, borderColor: colors.border }]}
            />
            <TouchableOpacity
              style={[cfs.addTaskBtn, { backgroundColor: colors.emerald }]}
              onPress={addChecklistItem}
            >
              <Ionicons name="add" size={16} color={Palette.bgDeep} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ── Habit ── */}
      {trackerType === 'habit' && (
        <View style={cfs.fields}>
          <Text style={[cfs.fieldLabel, { color: colors.textMuted }]}>Frequency</Text>
          <View style={cfs.segRow}>
            {(['daily', 'weekly', 'monthly'] as const).map(f => {
              const sel = habitFreq === f;
              return (
                <TouchableOpacity
                  key={f}
                  style={[cfs.seg, { backgroundColor: sel ? colors.emerald : colors.card, borderColor: sel ? colors.emerald : colors.border }]}
                  onPress={() => setHabitFreq(f)}
                >
                  <Text style={[cfs.segText, { color: sel ? Palette.bgDeep : colors.textMuted }]}>
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={cfs.fieldRow}>
            <Text style={[cfs.fieldLabel, { color: colors.textMuted }]}>Target Days</Text>
            <TextInput
              value={habitTarget}
              onChangeText={setHabitTarget}
              keyboardType="numeric"
              placeholder="30"
              placeholderTextColor={colors.textMuted}
              style={[cfs.fieldInput, { color: colors.text, borderColor: colors.border }]}
            />
          </View>
        </View>
      )}

      {/* ── Units ── */}
      {trackerType === 'units' && (
        <View style={cfs.fields}>
          <View style={cfs.fieldRow}>
            <Text style={[cfs.fieldLabel, { color: colors.textMuted }]}>Unit Name</Text>
            <TextInput
              value={unitName}
              onChangeText={setUnitName}
              placeholder="pages, km, hours…"
              placeholderTextColor={colors.textMuted}
              style={[cfs.fieldInput, { color: colors.text, borderColor: colors.border }]}
            />
          </View>
          <View style={cfs.fieldRow}>
            <Text style={[cfs.fieldLabel, { color: colors.textMuted }]}>Target</Text>
            <TextInput
              value={unitTarget}
              onChangeText={setUnitTarget}
              keyboardType="numeric"
              placeholder="100"
              placeholderTextColor={colors.textMuted}
              style={[cfs.fieldInput, { color: colors.text, borderColor: colors.border }]}
            />
          </View>
          <View style={cfs.fieldRow}>
            <Text style={[cfs.fieldLabel, { color: colors.textMuted }]}>Starting At</Text>
            <TextInput
              value={unitCurrent}
              onChangeText={setUnitCurrent}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor={colors.textMuted}
              style={[cfs.fieldInput, { color: colors.text, borderColor: colors.border }]}
            />
          </View>
        </View>
      )}

      {/* Action buttons */}
      <View style={cfs.btnRow}>
        <TouchableOpacity
          style={[cfs.confirmBtn, { backgroundColor: colors.emerald, opacity: title.trim() ? 1 : 0.4 }]}
          onPress={onConfirm}
          disabled={!title.trim()}
        >
          <Ionicons name="checkmark" size={16} color={Palette.bgDeep} />
          <Text style={[cfs.confirmBtnText, { color: Palette.bgDeep }]}>Create Tracker</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[cfs.cancelBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={onCancel}
        >
          <Text style={[cfs.cancelBtnText, { color: colors.textMuted }]}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const cfs = StyleSheet.create({
  container: { borderRadius: Radius.lg, borderWidth: 1, padding: Spacing.base, gap: Spacing.base },
  nameInput: {
    fontSize: FontSize.base, fontWeight: '600',
    borderBottomWidth: 2, paddingBottom: 6,
  },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeCard: {
    width: '47%', borderRadius: Radius.md, borderWidth: 1.5,
    padding: Spacing.sm, gap: 5, alignItems: 'flex-start',
  },
  typeIconWrap: {
    width: 34, height: 34, borderRadius: Radius.sm,
    alignItems: 'center', justifyContent: 'center',
  },
  typeLabel: { fontSize: FontSize.sm, fontWeight: '700' },
  typeDesc: { fontSize: 10, lineHeight: 13 },
  fields: { gap: 10 },
  fieldRow: { gap: 4 },
  fieldLabel: { fontSize: FontSize.xs, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  fieldInput: {
    borderWidth: 1, borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm, paddingVertical: 8,
    fontSize: FontSize.sm,
  },
  segRow: { flexDirection: 'row', gap: 8 },
  seg: {
    flex: 1, alignItems: 'center', paddingVertical: 8,
    borderRadius: Radius.sm, borderWidth: 1,
  },
  segText: { fontSize: FontSize.xs, fontWeight: '700' },
  checkItemRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5 },
  checkItemText: { fontSize: FontSize.sm },
  addTaskInput: {
    flex: 1, borderWidth: 1, borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm, paddingVertical: 8,
    fontSize: FontSize.sm,
  },
  addTaskBtn: {
    width: 34, height: 34, borderRadius: Radius.sm,
    alignItems: 'center', justifyContent: 'center',
  },
  btnRow: { flexDirection: 'row', gap: 8 },
  confirmBtn: {
    flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 12, borderRadius: Radius.md,
  },
  confirmBtnText: { fontSize: FontSize.sm, fontWeight: '700' },
  cancelBtn: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingVertical: 12, borderRadius: Radius.md, borderWidth: 1,
  },
  cancelBtnText: { fontSize: FontSize.sm, fontWeight: '600' },
});

// ─── Outer sheet styles ───────────────────────────────────────────────────────

const styles = StyleSheet.create({
  content: { padding: Spacing.xl, gap: Spacing.xl, paddingBottom: 56 },

  sheetTitle: {
    fontSize: FontSize.xl, fontWeight: '800',
    textAlign: 'center', marginBottom: Spacing.sm,
  },
  bigBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 12, paddingVertical: 20, borderRadius: Radius.xl,
  },
  bigBtnText: { fontSize: FontSize.base, fontWeight: '700' },

  previewWrap: { borderRadius: Radius.lg, overflow: 'hidden', height: 200 },
  previewImg: { width: '100%', height: '100%' },
  completeBadge: {
    position: 'absolute', bottom: 12, right: 12,
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(11,21,18,0.82)',
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full,
  },
  completeLabel: { fontSize: FontSize.sm, fontWeight: '700' },

  section: { gap: Spacing.sm },
  sectionLabel: { fontSize: FontSize.xs, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },

  noteEdit: {
    borderRadius: Radius.md, borderWidth: 1,
    padding: Spacing.md, minHeight: 80,
    fontSize: FontSize.sm, textAlignVertical: 'top',
  },

  dashedAddRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    padding: Spacing.md, borderRadius: Radius.md, borderWidth: 1.5, borderStyle: 'dashed',
  },
  dashedAddText: { fontSize: FontSize.sm, fontWeight: '600' },

  photoRow: { flexDirection: 'row', gap: Spacing.sm },
  photoBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, padding: Spacing.md, borderRadius: Radius.md, borderWidth: 1,
  },
  photoBtnText: { fontSize: FontSize.sm, fontWeight: '600' },
});
