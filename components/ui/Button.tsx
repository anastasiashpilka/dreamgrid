import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/context/ThemeContext';
import { Palette, Radius, FontSize, Spacing } from '@/constants/Theme';

type Variant = 'primary' | 'outline' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface Props {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export default function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
  textStyle,
  icon,
}: Props) {
  const { colors } = useTheme();

  const heights: Record<Size, number> = { sm: 36, md: 48, lg: 56 };
  const fontSizes: Record<Size, number> = { sm: FontSize.sm, md: FontSize.base, lg: FontSize.md };

  const isDisabled = disabled || loading;

  if (variant === 'primary') {
    return (
      <TouchableOpacity
        onPress={onPress}
        disabled={isDisabled}
        activeOpacity={0.82}
        style={[{ borderRadius: Radius.lg, overflow: 'hidden' }, style]}
      >
        <LinearGradient
          colors={
            isDisabled
              ? [Palette.emerald900, Palette.emerald900]
              : [Palette.emerald400, Palette.emerald700]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.base, { height: heights[size], opacity: isDisabled ? 0.5 : 1 }]}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              {icon}
              <Text
                style={[
                  styles.text,
                  { fontSize: fontSizes[size], color: Palette.bgDeep, fontWeight: '700' },
                  textStyle,
                ]}
              >
                {label}
              </Text>
            </>
          )}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  const outlineStyle: ViewStyle = {
    borderWidth: 1.5,
    borderColor: variant === 'danger' ? Palette.error : colors.emerald,
    backgroundColor: 'transparent',
  };

  const ghostStyle: ViewStyle = {
    backgroundColor: 'transparent',
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.7}
      style={[
        styles.base,
        { height: heights[size], borderRadius: Radius.lg },
        variant === 'outline' ? outlineStyle : ghostStyle,
        isDisabled && { opacity: 0.5 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.emerald} size="small" />
      ) : (
        <>
          {icon}
          <Text
            style={[
              styles.text,
              {
                fontSize: fontSizes[size],
                color:
                  variant === 'danger'
                    ? Palette.error
                    : variant === 'outline'
                    ? colors.emerald
                    : colors.textSec,
              },
              textStyle,
            ]}
          >
            {label}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: Spacing.xl,
  },
  text: {
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
