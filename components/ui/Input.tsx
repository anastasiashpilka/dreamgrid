import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInputProps,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/context/ThemeContext';
import { Palette, Radius, Spacing, FontSize } from '@/constants/Theme';

interface Props extends TextInputProps {
  label?: string;
  error?: string;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  isPassword?: boolean;
  containerStyle?: ViewStyle;
}

export default function Input({
  label,
  error,
  leftIcon,
  isPassword = false,
  containerStyle,
  ...rest
}: Props) {
  const { colors } = useTheme();
  const [showPw, setShowPw] = useState(false);
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? Palette.error
    : focused
    ? colors.emerald
    : colors.border;

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label && (
        <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text>
      )}
      <View
        style={[
          styles.row,
          { backgroundColor: colors.surface, borderColor, borderWidth: 1.5 },
        ]}
      >
        {leftIcon && (
          <Ionicons
            name={leftIcon}
            size={18}
            color={focused ? colors.emerald : colors.textMuted}
            style={styles.icon}
          />
        )}
        <TextInput
          {...rest}
          secureTextEntry={isPassword && !showPw}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholderTextColor={colors.textMuted}
          style={[
            styles.input,
            {
              color: colors.text,
              fontSize: FontSize.base,
            },
          ]}
        />
        {isPassword && (
          <TouchableOpacity onPress={() => setShowPw(v => !v)} style={styles.icon}>
            <Ionicons
              name={showPw ? 'eye-off' : 'eye'}
              size={18}
              color={colors.textMuted}
            />
          </TouchableOpacity>
        )}
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: { fontSize: FontSize.sm, fontWeight: '500', marginLeft: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    minHeight: 50,
  },
  icon: { padding: 4 },
  input: { flex: 1, paddingVertical: Spacing.md },
  error: { fontSize: FontSize.xs, color: Palette.error, marginLeft: 2 },
});
