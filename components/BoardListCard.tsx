import SuccessOverlay from '@/components/SuccessOverlay';
import ProgressBar from '@/components/ui/ProgressBar';
import { FontSize, Palette, Radius, Spacing } from '@/constants/Theme';
import { useTheme } from '@/context/ThemeContext';
import { VisionBoard } from '@/lib/types';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  Dimensions,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const { width } = Dimensions.get('window');
const CARD_HEIGHT = 200;

interface Props {
  board: VisionBoard;
  progress: number;
  onPress: () => void;
}

const CATEGORY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  Career: 'briefcase',
  Health: 'heart',
  Wealth: 'trending-up',
  Social: 'people',
  Personal: 'star',
};

export default function BoardListCard({ board, progress, onPress }: Props) {
  const { colors } = useTheme();

  const heroSlot = board.slots.find(s => s.imageUri);
  const filledSlots = board.slots.filter(s => s.imageUri).length;
  const isComplete = progress >= 100;

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.card, borderColor: isComplete ? Palette.gold + '66' : colors.border }]}
      onPress={onPress}
      activeOpacity={0.82}
      accessibilityLabel={`${board.title}, ${board.category} board, ${Math.round(progress)}% complete`}
      accessibilityRole="button"
    >
      {/* Hero image */}
      <View style={styles.heroWrap}>
        {heroSlot?.imageUri ? (
          <>
            <Image source={{ uri: heroSlot.imageUri }} style={styles.hero} resizeMode="cover" />
            <LinearGradient
              colors={['transparent', 'rgba(11,21,18,0.9)']}
              style={StyleSheet.absoluteFill}
            />
            <SuccessOverlay visible={isComplete} />
          </>
        ) : (
          <View style={[styles.heroPlaceholder, { backgroundColor: colors.surface }]}>
            <Ionicons name="grid-outline" size={40} color={colors.textMuted} />
            <Text style={[styles.placeholderText, { color: colors.textMuted }]}>
              No images yet
            </Text>
          </View>
        )}

        {/* Category badge */}
        <View style={[styles.catBadge, { backgroundColor: colors.card + 'CC' }]}>
          <Ionicons
            name={CATEGORY_ICONS[board.category] ?? 'star'}
            size={11}
            color={colors.emerald}
          />
          <Text style={[styles.catText, { color: colors.emerald }]}>{board.category}</Text>
        </View>

        {/* Slot count badge */}
        <View style={[styles.slotBadge, { backgroundColor: colors.card + 'CC' }]}>
          <Text style={[styles.slotText, { color: colors.textMuted }]}>
            {filledSlots}/{board.layout}
          </Text>
        </View>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            {board.title}
          </Text>
          <View style={styles.arrowWrap}>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </View>
        </View>

        <View style={styles.progressRow}>
          <ProgressBar
            progress={progress}
            height={5}
            gradientColors={
              isComplete ? [Palette.gold, Palette.goldDark] : [Palette.emerald400, Palette.emerald700]
            }
          />
          <Text
            style={[
              styles.progressPct,
              { color: isComplete ? Palette.gold : colors.emerald },
            ]}
          >
            {Math.round(progress)}%
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroWrap: {
    height: CARD_HEIGHT,
    width: '100%',
    overflow: 'hidden',
  },
  hero: {
    width: '100%',
    height: '100%',
  },
  heroPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  placeholderText: { fontSize: FontSize.sm },
  catBadge: {
    position: 'absolute',
    top: Spacing.md,
    left: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  catText: { fontSize: FontSize.xs, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  slotBadge: {
    position: 'absolute',
    top: Spacing.md,
    right: Spacing.md,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  slotText: { fontSize: FontSize.xs, fontWeight: '600' },
  footer: {
    padding: Spacing.base,
    gap: Spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { fontSize: FontSize.md, fontWeight: '700', flex: 1 },
  arrowWrap: {},
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  progressPct: { fontSize: FontSize.xs, fontWeight: '700', width: 32, textAlign: 'right' },
});
