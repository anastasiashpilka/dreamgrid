import { FontSize, Palette } from '@/constants/Theme';
import { useTheme } from '@/context/ThemeContext';
import { Category } from '@/lib/types';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type CategoryValues = Partial<Record<Category, number>>;

interface Props {
  values: CategoryValues;
  size?: number;
  onCategoryPress?: (cat: Category) => void;
}

const CATEGORIES: { key: Category; color: string; label: string }[] = [
  { key: 'Career', color: '#3B82F6', label: 'Career' },
  { key: 'Health', color: '#EF4444', label: 'Health' },
  { key: 'Wealth', color: Palette.emerald500, label: 'Wealth' },
  { key: 'Social', color: '#A855F7', label: 'Social' },
  { key: 'Personal', color: Palette.gold, label: 'Personal' },
];

const N = CATEGORIES.length;
const DEG = 360 / N; // 72°

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}

function getPoint(
  cx: number,
  cy: number,
  r: number,
  angleDeg: number,
): { x: number; y: number } {
  return {
    x: cx + r * Math.sin(toRad(angleDeg)),
    y: cy - r * Math.cos(toRad(angleDeg)),
  };
}

interface LineProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  thickness?: number;
  opacity?: number;
}

function Line({ x1, y1, x2, y2, color, thickness = 1.5, opacity = 1 }: LineProps) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.sqrt(dx * dx + dy * dy);
  if (length < 0.5) return null;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          left: (x1 + x2) / 2 - length / 2,
          top: (y1 + y2) / 2 - thickness / 2,
          width: length,
          height: thickness,
          backgroundColor: color,
          opacity,
          transform: [{ rotate: `${angle}deg` }],
        },
      ]}
    />
  );
}

const LABEL_PAD = 40;

export default function BalanceWheel({ values, size = 240, onCategoryPress }: Props) {
  const { colors } = useTheme();
  const totalSize = size + LABEL_PAD * 2;
  const cx = totalSize / 2;
  const cy = totalSize / 2;
  const maxR = size * 0.36;
  const labelR = size * 0.46;
  const rings = [0.25, 0.5, 0.75, 1];
  const outerPoints = CATEGORIES.map((_, i) => getPoint(cx, cy, maxR, i * DEG));

  // Progress points per category
  const progressPoints = CATEGORIES.map((cat, i) => {
    const pct = (values[cat.key] ?? 0) / 100;
    return getPoint(cx, cy, maxR * pct, i * DEG);
  });

  // Label positions
  const labelPoints = CATEGORIES.map((_, i) => getPoint(cx, cy, labelR, i * DEG));

  return (
    <View style={{ alignItems: 'center', gap: 8 }}>
      <View style={{ width: totalSize, height: totalSize }}>
        {/* Background grid rings */}
        {rings.map((r, i) => {
          const d = maxR * r * 2;
          return (
            <View
              key={i}
              style={[
                StyleSheet.absoluteFill,
                {
                  left: cx - maxR * r,
                  top: cy - maxR * r,
                  width: d,
                  height: d,
                  borderRadius: d / 2,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: 'transparent',
                },
              ]}
            />
          );
        })}

        {/* Axis spokes (gray, full length) */}
        {outerPoints.map((pt, i) => (
          <Line
            key={`spoke-${i}`}
            x1={cx}
            y1={cy}
            x2={pt.x}
            y2={pt.y}
            color={colors.border}
            thickness={1}
            opacity={0.7}
          />
        ))}

        {/* Filled progress polygon lines (colored, center to progress pt) */}
        {progressPoints.map((pt, i) => (
          <Line
            key={`prog-${i}`}
            x1={cx}
            y1={cy}
            x2={pt.x}
            y2={pt.y}
            color={CATEGORIES[i].color}
            thickness={2.5}
          />
        ))}

        {/* Polygon outline connecting adjacent progress points */}
        {progressPoints.map((pt, i) => {
          const next = progressPoints[(i + 1) % N];
          return (
            <Line
              key={`poly-${i}`}
              x1={pt.x}
              y1={pt.y}
              x2={next.x}
              y2={next.y}
              color={CATEGORIES[i].color}
              thickness={1.5}
              opacity={0.7}
            />
          );
        })}

        {/* Outer polygon outline (faint) */}
        {outerPoints.map((pt, i) => {
          const next = outerPoints[(i + 1) % N];
          return (
            <Line
              key={`outer-${i}`}
              x1={pt.x}
              y1={pt.y}
              x2={next.x}
              y2={next.y}
              color={colors.borderLight}
              thickness={1}
              opacity={0.4}
            />
          );
        })}

        {/* Progress dots */}
        {progressPoints.map((pt, i) => {
          const r = 5;
          return (
            <View
              key={`dot-${i}`}
              style={[
                StyleSheet.absoluteFill,
                {
                  left: pt.x - r,
                  top: pt.y - r,
                  width: r * 2,
                  height: r * 2,
                  borderRadius: r,
                  backgroundColor: CATEGORIES[i].color,
                },
              ]}
            />
          );
        })}

        {/* Center dot */}
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              left: cx - 5,
              top: cy - 5,
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: colors.emerald,
            },
          ]}
        />

        {/* Category labels — positioned in the padded container so they never clip */}
        {CATEGORIES.map((cat, i) => {
          const lp = labelPoints[i];
          const angle = i * DEG;
          // Horizontal anchor: labels on the right half align left, left half align right, top/bottom center
          const isRight = angle > 20 && angle < 160;
          const isLeftSide = angle > 200 && angle < 340;
          const isTopOrBottom = !isRight && !isLeftSide;

          const LABEL_W = 72;
          const left = isRight
            ? lp.x + 4                      // anchor at left edge
            : isLeftSide
              ? lp.x - LABEL_W - 4            // anchor at right edge
              : lp.x - LABEL_W / 2;           // centered

          const top = angle < 20 || angle > 340
            ? lp.y - 22                     // top — above the point
            : angle > 160 && angle < 200
              ? lp.y + 4                      // bottom — below the point
              : lp.y - 11;                    // sides — vertically centered

          return (
            <TouchableOpacity
              key={`label-${i}`}
              style={{
                position: 'absolute',
                left,
                top,
                width: LABEL_W,
                alignItems: isLeftSide ? 'flex-end' : isRight ? 'flex-start' : 'center',
              }}
              onPress={() => onCategoryPress?.(cat.key)}
              activeOpacity={0.7}
            >
              <Text style={[styles.label, { color: cat.color }]} numberOfLines={1}>
                {cat.label}
              </Text>
              <Text style={[styles.pct, { color: colors.textMuted }]}>
                {Math.round(values[cat.key] ?? 0)}%
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Legend row */}
      <View style={styles.legend}>
        {CATEGORIES.map(cat => (
          <TouchableOpacity key={cat.key} style={styles.legendItem} onPress={() => onCategoryPress?.(cat.key)} activeOpacity={0.7}>
            <View style={[styles.legendDot, { backgroundColor: cat.color }]} />
            <Text style={[styles.legendLabel, { color: colors.textMuted }]}>{cat.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },
  pct: { fontSize: 9 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 7, height: 7, borderRadius: 3.5 },
  legendLabel: { fontSize: FontSize.xs },
});
