import { FontSize, Palette, Radius, Spacing } from '@/constants/Theme';
import { useTheme } from '@/context/ThemeContext';
import { SlotCount, VisionBoard } from '@/lib/types';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import {
  Alert,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AIModal from './AIModal';
import SuccessOverlay from './SuccessOverlay';
import ProgressBar from './ui/ProgressBar';

interface Props {
  board: VisionBoard;
  trackerProgress?: number;
  onUpdate: (board: VisionBoard) => void;
  onDelete: () => void;
}

const COLUMNS: Record<SlotCount, number> = { 4: 2, 6: 2, 8: 2 };

export default function VisionBoardCard({ board, trackerProgress = 0, onUpdate, onDelete }: Props) {
  const { colors } = useTheme();
  const [aiModalSlot, setAiModalSlot] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(board.title);

  const cols = COLUMNS[board.layout];
  const slots = Array.from({ length: board.layout }, (_, i) => board.slots[i] ?? { id: `${i}` });

  const updateSlotImage = (index: number, uri: string, prompt?: string) => {
    const newSlots = [...board.slots];
    newSlots[index] = { ...slots[index], imageUri: uri, aiPrompt: prompt };
    onUpdate({ ...board, slots: newSlots });
  };

  const pickFromGallery = async (index: number) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow photo access in settings.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!result.canceled && result.assets[0]) {
      updateSlotImage(index, result.assets[0].uri);
    }
  };

  const handleSlotPress = (index: number) => {
    if (slots[index]?.imageUri) {
      Alert.alert('Change Photo', '', [
        { text: 'AI Generation', onPress: () => setAiModalSlot(index) },
        { text: 'Choose from Gallery', onPress: () => pickFromGallery(index) },
        {
          text: 'Remove Photo',
          style: 'destructive',
          onPress: () => {
            const newSlots = [...board.slots];
            const existing = slots[index];
            newSlots[index] = { id: existing.id, label: existing.label, aiPrompt: existing.aiPrompt };
            onUpdate({ ...board, slots: newSlots });
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]);
    } else {
      Alert.alert('Add Image', '', [
        { text: 'AI Generation', onPress: () => setAiModalSlot(index) },
        { text: 'Choose from Gallery', onPress: () => pickFromGallery(index) },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  const saveTitle = () => {
    setEditingTitle(false);
    if (titleDraft.trim()) onUpdate({ ...board, title: titleDraft.trim() });
  };

  const isComplete = trackerProgress >= 100;

  return (
    <View style={[styles.container, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {/* Title row */}
      <View style={styles.titleRow}>
        {editingTitle ? (
          <TextInput
            value={titleDraft}
            onChangeText={setTitleDraft}
            onBlur={saveTitle}
            onSubmitEditing={saveTitle}
            autoFocus
            style={[styles.titleInput, { color: colors.text, borderBottomColor: colors.emerald }]}
          />
        ) : (
          <TouchableOpacity onPress={() => setEditingTitle(true)} style={{ flex: 1 }}>
            <Text style={[styles.boardTitle, { color: colors.text }]}>{board.title}</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          onPress={() =>
            Alert.alert('Delete Board', 'This cannot be undone.', [
              { text: 'Delete', style: 'destructive', onPress: onDelete },
              { text: 'Cancel', style: 'cancel' },
            ])
          }
        >
          <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Category tag */}
      <Text style={[styles.category, { color: colors.emerald }]}>{board.category}</Text>

      {/* Grid */}
      <View style={[styles.grid, { gap: 6 }]}>
        {slots.map((slot, i) => (
          <TouchableOpacity
            key={slot.id ?? i}
            style={[
              styles.slot,
              {
                width: `${100 / cols - 2}%`,
                aspectRatio: 1,
                backgroundColor: colors.surface,
                borderColor: colors.border,
                overflow: 'hidden',
              },
            ]}
            onPress={() => handleSlotPress(i)}
            activeOpacity={0.8}
          >
            {slot.imageUri ? (
              <>
                <Image source={{ uri: slot.imageUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                <SuccessOverlay visible={isComplete} />
              </>
            ) : (
              <View style={styles.emptySlot}>
                <Ionicons name="add" size={22} color={colors.textMuted} />
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* Progress */}
      <View style={styles.progressSection}>
        <View style={styles.progressRow}>
          <Text style={[styles.progressLabel, { color: colors.textMuted }]}>Progress</Text>
          <Text style={[styles.progressPct, { color: isComplete ? Palette.gold : colors.emerald }]}>
            {Math.round(trackerProgress)}%
          </Text>
        </View>
        <ProgressBar
          progress={trackerProgress}
          height={6}
          gradientColors={isComplete ? [Palette.gold, Palette.goldDark] : [Palette.emerald400, Palette.emerald700]}
        />
      </View>

      {/* AI Modal */}
      {aiModalSlot !== null && (
        <AIModal
          visible
          onClose={() => setAiModalSlot(null)}
          onSelectImage={(uri, prompt) => {
            updateSlotImage(aiModalSlot, uri, prompt);
            setAiModalSlot(null);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.base,
    gap: Spacing.md,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  boardTitle: { fontSize: FontSize.md, fontWeight: '700', flex: 1 },
  titleInput: {
    fontSize: FontSize.md,
    fontWeight: '700',
    flex: 1,
    borderBottomWidth: 1.5,
    paddingBottom: 2,
  },
  category: { fontSize: FontSize.xs, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  slot: { borderRadius: Radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  emptySlot: { alignItems: 'center', justifyContent: 'center', flex: 1 },
  progressSection: { gap: 6 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressLabel: { fontSize: FontSize.xs },
  progressPct: { fontSize: FontSize.sm, fontWeight: '700' },
});
