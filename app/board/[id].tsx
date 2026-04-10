import CompletionCelebration from '@/components/CompletionCelebration';
import SlotBottomSheet from '@/components/SlotBottomSheet';
import SuccessOverlay from '@/components/SuccessOverlay';
import TrackerCard, { TRACKER_TYPE_META } from '@/components/TrackerCard';
import ProgressBar from '@/components/ui/ProgressBar';
import { FontSize, Palette, Radius, Spacing } from '@/constants/Theme';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useShareToStories } from '@/hooks/useShareToStories';
import { useTrackers } from '@/hooks/useTrackers';
import { useVisions } from '@/hooks/useVisions';
import { uploadImageFromUrl } from '@/lib/supabase';
import { Category, TrackerInitData, TrackerType, VisionSlot } from '@/lib/types';
import { Ionicons } from '@expo/vector-icons';
import BottomSheet from '@gorhom/bottom-sheet';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const { width } = Dimensions.get('window');
const H_PADDING = Spacing.xl * 2;
const GAP = 8;

const TRACKER_TYPES_META = (Object.entries(TRACKER_TYPE_META) as [TrackerType, { icon: string; label: string }][]).map(
  ([type, meta]) => ({ type, ...meta }),
);

export default function BoardDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { user } = useAuth();
  const { boards, updateBoard, removeBoard, loading: boardsLoading } = useVisions();
  const { trackers, addTracker, updateTracker, removeTracker } = useTrackers();

  const board = boards.find(b => b.id === id);
  const boardTrackers = trackers.filter(t => t.visionBoardId === id);

  const [titleDraft, setTitleDraft] = useState(board?.title === 'My Vision' ? '' : (board?.title ?? ''));
  const [activeSlotIndex, setActiveSlotIndex] = useState(0);
  const sheetRef = useRef<BottomSheet>(null);
  const [showAddTracker, setShowAddTracker] = useState(false);
  const [newTrackerTitle, setNewTrackerTitle] = useState('');
  const [newTrackerType, setNewTrackerType] = useState<TrackerType>('checklist');
  const [showCelebration, setShowCelebration] = useState(false);
  const prevOverallRef = useRef<number>(0);

  // Board overview capturing
  const boardRef = useRef<any>(null);
  const { share: shareBoard, isCapturing: isCapturingBoard } = useShareToStories({ viewRef: boardRef });

  // Відстеження фокусу на заголовку (анімація)
  const titleFocus = useSharedValue(0);
  const titleAnimatedStyle = useAnimatedStyle(() => {
    return {
      borderColor: interpolateColor(
        titleFocus.value,
        [0, 1],
        ['transparent', colors.emerald]
      ),
      backgroundColor: interpolateColor(
        titleFocus.value,
        [0, 1],
        ['transparent', colors.surface]
      ),
      transform: [{ scale: withTiming(titleFocus.value === 1 ? 1.01 : 1, { duration: 250 }) }],
      shadowColor: colors.emerald,
      shadowOpacity: withTiming(titleFocus.value === 1 ? 0.2 : 0),
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 4 },
      elevation: titleFocus.value === 1 ? 4 : 0,
    };
  });

  useEffect(() => {
    if (board && board.title !== 'My Vision') setTitleDraft(board.title);
  }, [board?.title]);

  const cols = 2;
  const cellSize = (width - H_PADDING - GAP * (cols - 1)) / cols;

  const slots = board
    ? Array.from({ length: board.layout }, (_, i) => board.slots[i] ?? { id: `slot-${i}` })
    : [];

  const overall = boardTrackers.length
    ? boardTrackers.reduce((s, t) => s + t.progress, 0) / boardTrackers.length
    : 0;
  const isComplete = overall >= 100;

  useEffect(() => {
    const prev = prevOverallRef.current;
    prevOverallRef.current = overall;
    if (prev < 100 && overall >= 100) {
      setShowCelebration(true);
    }
  }, [overall]);

  const openSlot = useCallback((index: number) => {
    setActiveSlotIndex(index);
    sheetRef.current?.expand();
  }, []);

  const handleUpdateSlot = useCallback(
    (index: number, partial: Partial<VisionSlot>) => {
      if (!board) return;
      const newSlots = [...slots];
      newSlots[index] = { ...slots[index], ...partial };
      updateBoard({ ...board, slots: newSlots });
    },
    [board, slots, updateBoard],
  );

  const handleSlotImageSet = useCallback(
    async (slotIndex: number, uri: string, prompt?: string) => {
      handleUpdateSlot(slotIndex, { imageUri: uri, aiPrompt: prompt });
      if (user && uri.startsWith('http') && !uri.includes('supabase')) {
        try {
          const fileName = `${board?.id ?? 'board'}-slot${slotIndex}-${Date.now()}.jpg`;
          const storedUrl = await uploadImageFromUrl(user.id, uri, fileName);
          handleUpdateSlot(slotIndex, { imageUri: storedUrl });
        } catch {
          // keep original URL silently
        }
      }
    },
    [user, board, handleUpdateSlot],
  );

  const handleAddTracker = useCallback(
    async (title: string, category: Category, type: TrackerType, slotId: string, init?: TrackerInitData) => {
      if (!board) return;
      const newId = await addTracker(title, category, type, board.id, init);
      const slotIdx = slots.findIndex(s => s.id === slotId);
      if (slotIdx >= 0 && newId) handleUpdateSlot(slotIdx, { trackerId: newId });
    },
    [board, slots, addTracker, handleUpdateSlot],
  );

  if (!board) {
    if (boardsLoading) {
      return (
        <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
          <View style={styles.center}>
            <ActivityIndicator color={colors.emerald} size="large" />
          </View>
        </SafeAreaView>
      );
    }
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
        <View style={styles.center}>
          <Text style={{ color: colors.textMuted }}>Board not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const activeSlot = slots[activeSlotIndex] ?? { id: `slot-${activeSlotIndex}` };
  const linkedTracker = activeSlot.trackerId
    ? boardTrackers.find(t => t.id === activeSlot.trackerId)
    : undefined;

  const slotsWithNotes = slots.filter(s => s.note);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Header ── */}
          <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={24} color={colors.text} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={() => {
                Alert.alert(
                  'Delete Board',
                  'Are you sure you want to delete board?',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: async () => {
                        await removeBoard(board.id);
                        router.back();
                      },
                    },
                  ]
                );
              }}
            >
              <Ionicons name="trash-outline" size={20} color="#EF4444" />
            </TouchableOpacity>
          </View>

          {/* ── Capturable Overview Container ── */}
          <View
            ref={boardRef}
            collapsable={false}
            style={{
              backgroundColor: colors.bg,
              padding: Spacing.md,
              marginHorizontal: -Spacing.md,
              borderRadius: Radius.xl,
              gap: Spacing.lg,
            }}
          >
            {/* ── Title ── */}
            <Animated.View style={[styles.titleInputContainer, titleAnimatedStyle]}>
              <TextInput
                value={titleDraft}
                onChangeText={setTitleDraft}
                onFocus={() => { titleFocus.value = withTiming(1, { duration: 250 }); }}
                onBlur={() => {
                  titleFocus.value = withTiming(0, { duration: 250 });
                  if (board && titleDraft.trim()) updateBoard({ ...board, title: titleDraft.trim() });
                }}
                onSubmitEditing={() => {
                  if (board && titleDraft.trim()) updateBoard({ ...board, title: titleDraft.trim() });
                }}
                placeholder="Введіть назву дошки..."
                placeholderTextColor={colors.textMuted}
                style={[styles.titleInputBox, { color: colors.text }]}
              />
            </Animated.View>

            {/* ── Progress Card (shown only once board has content) ── */}
            {(slots.some(s => s.imageUri) || boardTrackers.length > 0) && (
              <View
                style={[
                  styles.progressCard,
                  { backgroundColor: colors.card, borderColor: isComplete ? Palette.gold + '66' : colors.border },
                ]}
              >
                <LinearGradient
                  colors={[Palette.emerald900 + '55', 'transparent']}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.progressHeader}>
                  <Text style={[styles.progressLabel, { color: colors.textMuted }]}>Прогрес дошки</Text>
                  <Text style={[styles.progressPct, { color: isComplete ? Palette.gold : colors.emerald }]}>
                    {Math.round(overall)}%
                  </Text>
                </View>
                <ProgressBar
                  progress={overall}
                  height={8}
                  gradientColors={
                    isComplete
                      ? [Palette.gold, Palette.goldDark]
                      : [Palette.emerald400, Palette.emerald700]
                  }
                />
                <View style={styles.progressStats}>
                  <Text style={[styles.progressStat, { color: colors.textMuted }]}>
                    {slots.filter(s => s.imageUri).length}/{board.layout} фото
                  </Text>
                  <Text style={[styles.progressStat, { color: colors.textMuted }]}>
                    {boardTrackers.filter(t => t.completed).length}/{boardTrackers.length} цілей
                  </Text>
                </View>
              </View>
            )}

            {/* ── Vision Grid ── */}
            {slots.every(s => !s.imageUri) && (
              <View style={[styles.gridGuide, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Ionicons name="hand-right-outline" size={18} color={colors.emerald} />
                <Text style={[styles.gridGuideText, { color: colors.textMuted }]}>
                  Натисніть на будь-яку комірку, щоб додати фото і оживити свою мрію
                </Text>
              </View>
            )}
            <View style={styles.grid}>
              {slots.map((slot, i) => {
                const slotTracker = slot.trackerId
                  ? boardTrackers.find(t => t.id === slot.trackerId)
                  : undefined;
                const slotComplete = slotTracker ? slotTracker.progress >= 100 : false;

                return (
                  <TouchableOpacity
                    key={slot.id ?? i}
                    style={[
                      styles.cell,
                      {
                        width: cellSize,
                        height: cellSize,
                        borderColor: slotComplete
                          ? Palette.gold + '66'
                          : colors.border,
                        borderStyle: slot.imageUri ? 'solid' : 'dashed',
                        backgroundColor: slot.imageUri ? colors.surface : 'transparent',
                      },
                    ]}
                    onPress={() => openSlot(i)}
                    activeOpacity={0.82}
                    accessibilityLabel={slot.imageUri ? `Slot ${i + 1}, tap to edit${slotComplete ? ', goal achieved' : ''}` : `Slot ${i + 1}, tap to add image`}
                    accessibilityRole="button"
                  >
                    {slot.imageUri ? (
                      <>
                        <Image
                          source={{ uri: slot.imageUri }}
                          style={StyleSheet.absoluteFill}
                          resizeMode="cover"
                        />
                        {slotTracker && (
                          <View style={styles.slotProgressBar}>
                            <ProgressBar
                              progress={slotTracker.progress}
                              height={3}
                              gradientColors={
                                slotComplete
                                  ? [Palette.gold, Palette.goldDark]
                                  : [Palette.emerald400, Palette.emerald700]
                              }
                              animated={false}
                            />
                          </View>
                        )}
                        {slot.note ? (
                          <View style={[styles.noteDot, { backgroundColor: colors.card + 'DD' }]}>
                            <Ionicons name="document-text" size={11} color={colors.emerald} />
                          </View>
                        ) : null}
                        <SuccessOverlay visible={slotComplete} />
                      </>
                    ) : (
                      <View style={styles.emptySlot}>
                        <Ionicons name="add" size={30} color={colors.emerald} />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Share to Instagram Button (Only visible when completed and not capturing) */}
          {isComplete && (
            <TouchableOpacity
              style={[
                styles.shareBtn,
                { backgroundColor: colors.surface, borderColor: Palette.gold + '88' },
              ]}
              onPress={shareBoard}
              disabled={isCapturingBoard}
            >
              <Ionicons name="logo-instagram" size={18} color={Palette.gold} />
              <Text style={[styles.shareBtnText, { color: Palette.gold }]}>
                {isCapturingBoard ? 'Підготовка...' : 'Поширити всю дошку в IG Stories'}
              </Text>
            </TouchableOpacity>
          )}

          {/* ── Нотатки ── */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Нотатки</Text>
          {slotsWithNotes.length === 0 ? (
            <View style={[styles.emptySection, { borderColor: colors.border, backgroundColor: colors.surface }]}>
              <Ionicons name="create-outline" size={22} color={colors.textMuted} />
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                Натисніть на комірку з фото, щоб додати нотатку
              </Text>
            </View>
          ) : (
            slotsWithNotes.map(slot => {
              const idx = slots.indexOf(slot);
              return (
                <TouchableOpacity
                  key={`note-${slot.id}`}
                  style={[styles.noteCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                  onPress={() => openSlot(idx)}
                  activeOpacity={0.82}
                >
                  <View style={styles.noteCardHeader}>
                    {slot.imageUri ? (
                      <Image source={{ uri: slot.imageUri }} style={styles.noteThumbnail} />
                    ) : (
                      <View style={[styles.noteThumbnailPlaceholder, { backgroundColor: colors.surface }]}>
                        <Text style={[{ color: colors.textMuted, fontSize: FontSize.xs, fontWeight: '700' }]}>{idx + 1}</Text>
                      </View>
                    )}
                    <Text style={[styles.noteCardSlot, { color: colors.textMuted }]}>Slot {idx + 1}</Text>
                    <Ionicons name="chevron-forward" size={14} color={colors.textMuted} style={{ marginLeft: 'auto' }} />
                  </View>
                  <Text style={[styles.noteText, { color: colors.text }]} numberOfLines={3}>
                    {slot.note}
                  </Text>
                </TouchableOpacity>
              );
            })
          )}

          {/* ── Trackers Section ── */}
          <View style={styles.trackerHeaderRow}>
            <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>Активні трекери</Text>
            <TouchableOpacity
              style={[styles.addTrackerBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => setShowAddTracker(true)}
            >
              <Ionicons name="add" size={15} color={colors.emerald} />
              <Text style={[styles.addTrackerText, { color: colors.emerald }]}>Додати</Text>
            </TouchableOpacity>
          </View>

          {boardTrackers.length === 0 ? (
            <View style={[styles.emptySection, { borderColor: colors.border, backgroundColor: colors.surface }]}>
              <Ionicons name="bar-chart-outline" size={22} color={colors.textMuted} />
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                Натисніть на комірку, щоб прив'язати трекер, або кнопку "Додати" вище
              </Text>
            </View>
          ) : (
            boardTrackers.map(tracker => (
              <TrackerCard
                key={tracker.id}
                tracker={tracker}
                onUpdate={updateTracker}
                onDelete={() => {
                  removeTracker(tracker.id);
                  const slotIdx = slots.findIndex(s => s.trackerId === tracker.id);
                  if (slotIdx >= 0) handleUpdateSlot(slotIdx, { trackerId: undefined });
                }}
              />
            ))
          )}

          <View style={{ height: 40 }} />
        </ScrollView>

        {/* ── Add Tracker Modal ── */}
        <Modal visible={showAddTracker} animationType="slide" transparent>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <TouchableOpacity
              style={[styles.modalBackdrop, { justifyContent: 'flex-end' }]}
              activeOpacity={1}
              onPress={() => { setShowAddTracker(false); Keyboard.dismiss(); }}
            >
              <TouchableOpacity activeOpacity={1} onPress={() => Keyboard.dismiss()}>
                <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={[styles.handle, { backgroundColor: colors.border }]} />
                  <ScrollView
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.modalContent}
                    bounces={false}
                  >
                    <View style={styles.modalHeaderRow}>
                      <Text style={[styles.modalTitle, { color: colors.text }]}>Новий трекер</Text>
                      <TouchableOpacity onPress={() => { setShowAddTracker(false); Keyboard.dismiss(); }}>
                        <Ionicons name="close" size={22} color={colors.textMuted} />
                      </TouchableOpacity>
                    </View>

                    <TextInput
                      value={newTrackerTitle}
                      onChangeText={setNewTrackerTitle}
                      placeholder="Назва трекера…"
                      placeholderTextColor={colors.textMuted}
                      autoFocus
                      returnKeyType="done"
                      onSubmitEditing={() => Keyboard.dismiss()}
                      style={[
                        styles.modalInput,
                        {
                          backgroundColor: colors.surface,
                          borderColor: newTrackerTitle.length > 0 ? colors.emerald : colors.border,
                          color: colors.text,
                        },
                      ]}
                    />

                    <Text style={[styles.modalSub, { color: colors.textMuted }]}>Тип</Text>
                    <View style={styles.typeRow}>
                      {TRACKER_TYPES_META.map(t => {
                        const sel = newTrackerType === t.type;
                        return (
                          <TouchableOpacity
                            key={t.type}
                            style={[
                              styles.typeOption,
                              {
                                backgroundColor: sel ? colors.emerald + '20' : colors.surface,
                                borderColor: sel ? colors.emerald : colors.border,
                              },
                            ]}
                            onPress={() => setNewTrackerType(t.type)}
                          >
                            <Ionicons
                              name={t.icon as keyof typeof Ionicons.glyphMap}
                              size={20}
                              color={sel ? colors.emerald : colors.textMuted}
                            />
                            <Text style={[styles.typeLabel, { color: sel ? colors.emerald : colors.textMuted }]}>
                              {t.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    <TouchableOpacity
                      style={{ borderRadius: Radius.lg, overflow: 'hidden' }}
                      onPress={() => {
                        if (!newTrackerTitle.trim()) return;
                        addTracker(newTrackerTitle.trim(), board.category, newTrackerType, board.id);
                        setNewTrackerTitle('');
                        setNewTrackerType('checklist');
                        setShowAddTracker(false);
                        Keyboard.dismiss();
                      }}
                      disabled={!newTrackerTitle.trim()}
                    >
                      <LinearGradient
                        colors={!newTrackerTitle.trim() ? [Palette.emerald900, Palette.emerald900] : [Palette.emerald400, Palette.emerald700]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={[styles.confirmGradient, { opacity: !newTrackerTitle.trim() ? 0.5 : 1 }]}
                      >
                        <Text style={styles.confirmText}>Створити трекер</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </ScrollView>
                </View>
              </TouchableOpacity>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </Modal>

        <SlotBottomSheet
          slot={activeSlot}
          slotIndex={activeSlotIndex}
          linkedTracker={linkedTracker}
          boardCategory={board.category}
          sheetRef={sheetRef}
          onUpdateSlot={handleUpdateSlot}
          onImageSet={handleSlotImageSet}
          onAddTracker={handleAddTracker}
          onUpdateTracker={updateTracker}
          onDeleteTracker={trackerId => {
            removeTracker(trackerId);
            const slotIdx = slots.findIndex(s => s.trackerId === trackerId);
            if (slotIdx >= 0) handleUpdateSlot(slotIdx, { trackerId: undefined });
          }}
        />
      </KeyboardAvoidingView>
      <CompletionCelebration
        visible={showCelebration}
        boardTitle={board?.title ?? ''}
        onDismiss={() => setShowCelebration(false)}
        onShare={isComplete ? shareBoard : undefined}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { padding: Spacing.xl, gap: Spacing.lg, paddingBottom: 48 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  backBtn: {
    padding: Spacing.sm,
    marginLeft: -Spacing.sm,
  },
  deleteBtn: {
    padding: Spacing.sm,
    marginRight: -Spacing.sm,
    backgroundColor: '#EF44441A',
    borderRadius: Radius.full,
  },

  titleInputContainer: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  titleInputBox: {
    fontSize: FontSize.xl,
    fontWeight: '800',
  },

  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: 12,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    marginTop: -Spacing.sm,
  },
  shareBtnText: {
    fontSize: FontSize.sm,
    fontWeight: '700',
  },

  progressCard: {
    borderRadius: Radius.xl, borderWidth: 1,
    padding: Spacing.base, gap: Spacing.md, overflow: 'hidden',
  },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressLabel: { fontSize: FontSize.sm },
  progressPct: { fontSize: FontSize.lg, fontWeight: '800' },
  progressStats: { flexDirection: 'row', justifyContent: 'space-between' },
  progressStat: { fontSize: FontSize.xs },

  gridGuide: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    padding: Spacing.md, borderRadius: Radius.md, borderWidth: 1,
  },
  gridGuideText: { fontSize: FontSize.sm, flex: 1, lineHeight: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  cell: { borderRadius: Radius.xl, borderWidth: 1.5, overflow: 'hidden' },
  emptySlot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  slotProgressBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: 5, paddingBottom: 5,
  },
  noteDot: {
    position: 'absolute', top: 5, right: 5,
    width: 20, height: 20, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },

  sectionTitle: { fontSize: FontSize.md, fontWeight: '700' },

  emptySection: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    padding: Spacing.lg, borderRadius: Radius.lg,
    borderWidth: 1.5, borderStyle: 'dashed',
  },
  emptyText: { fontSize: FontSize.sm, flex: 1 },

  noteCard: {
    borderRadius: Radius.lg, borderWidth: 1,
    padding: Spacing.md, gap: Spacing.sm,
  },
  noteCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  noteThumbnail: { width: 28, height: 28, borderRadius: 8 },
  noteThumbnailPlaceholder: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  noteCardSlot: { fontSize: FontSize.xs, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  noteText: { fontSize: FontSize.sm, lineHeight: 20 },

  trackerHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  addTrackerBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: Radius.md, borderWidth: 1,
  },
  addTrackerText: { fontSize: FontSize.xs, fontWeight: '600' },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)' },
  modalSheet: {
    borderTopLeftRadius: Radius.xxl, borderTopRightRadius: Radius.xxl,
    borderWidth: 1, overflow: 'hidden', maxHeight: '90%',
  },
  modalContent: { padding: Spacing.xl, gap: Spacing.lg, paddingBottom: 48 },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center' },
  modalHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: FontSize.xl, fontWeight: '800' },
  modalSub: { fontSize: FontSize.xs, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  modalInput: {
    borderWidth: 1.5, borderRadius: Radius.md, padding: Spacing.md,
    fontSize: FontSize.base, height: 50,
  },
  typeRow: { flexDirection: 'row', gap: Spacing.sm },
  typeOption: {
    flex: 1, alignItems: 'center', gap: 6,
    padding: Spacing.md, borderRadius: Radius.md, borderWidth: 1.5,
  },
  typeLabel: { fontSize: FontSize.xs, fontWeight: '600' },
  confirmGradient: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 14, borderRadius: Radius.lg,
  },
  confirmText: { fontSize: FontSize.base, fontWeight: '700', color: Palette.bgDeep },
});
