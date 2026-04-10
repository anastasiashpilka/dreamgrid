import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { Palette, FontSize, Spacing } from '@/constants/Theme';

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

interface Props {
  activity: boolean[]; // length 7, true = has activity
}

export default function WeeklyActivity({ activity }: Props) {
  const { colors } = useTheme();
  const today = new Date().getDay(); // 0=Sun
  const todayIdx = today === 0 ? 6 : today - 1; // convert to Mon=0

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.textMuted }]}>Weekly Activity</Text>
      <View style={styles.dots}>
        {DAYS.map((day, i) => {
          const isToday = i === todayIdx;
          const active = activity[i] ?? false;
          return (
            <View key={i} style={styles.dotCol}>
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor: active
                      ? Palette.emerald500
                      : isToday
                      ? Palette.emerald900
                      : colors.surface,
                    borderWidth: isToday ? 1.5 : 0,
                    borderColor: isToday ? Palette.emerald500 : 'transparent',
                  },
                ]}
              />
              <Text
                style={[
                  styles.dayLabel,
                  { color: isToday ? colors.emerald : colors.textMuted },
                ]}
              >
                {day}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.sm },
  label: { fontSize: FontSize.sm, fontWeight: '600', letterSpacing: 0.5 },
  dots: { flexDirection: 'row', gap: 8 },
  dotCol: { alignItems: 'center', gap: 4 },
  dot: { width: 28, height: 28, borderRadius: 14 },
  dayLabel: { fontSize: 10, fontWeight: '500' },
});
