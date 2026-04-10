import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { Palette, Spacing, FontSize, Radius } from '@/constants/Theme';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';

export default function SignupScreen() {
  const { colors } = useTheme();
  const { signUp } = useAuth();
  const router = useRouter();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!fullName.trim()) e.fullName = 'Full name is required';
    if (!email.includes('@')) e.email = 'Valid email required';
    if (password.length < 6) e.password = 'Min 6 characters';
    if (password !== confirm) e.confirm = 'Passwords do not match';
    if (!agreed) e.agreed = 'Please agree to terms';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSignUp = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await signUp(email, password, fullName);
      Alert.alert('Account created!', 'Please check your email to confirm.', [
        { text: 'OK', onPress: () => router.replace('/(auth)') },
      ]);
    } catch (e: unknown) {
      Alert.alert('Sign up failed', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <LinearGradient
        colors={[Palette.emerald900 + '55', Palette.bgDeep]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.4 }}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo */}
          <View style={styles.logoArea}>
            <View style={[styles.logoIcon, { backgroundColor: colors.emerald }]}>
              <Ionicons name="grid" size={28} color={Palette.bgDeep} />
            </View>
            <Text style={[styles.appName, { color: colors.text }]}>DreamGrid</Text>
            <Text style={[styles.tagline, { color: colors.textMuted }]}>
              Start building your dreams today
            </Text>
          </View>

          {/* Card */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Create Your Vision</Text>

            <View style={styles.fields}>
              <Input
                label="Full Name"
                value={fullName}
                onChangeText={setFullName}
                placeholder="Enter your full name"
                leftIcon="person-outline"
                error={errors.fullName}
              />
              <Input
                label="Email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="Enter your email"
                leftIcon="mail-outline"
                error={errors.email}
              />
              <Input
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="Create a password"
                leftIcon="lock-closed-outline"
                isPassword
                error={errors.password}
              />
              <Input
                label="Confirm Password"
                value={confirm}
                onChangeText={setConfirm}
                placeholder="Re-enter your password"
                leftIcon="lock-closed-outline"
                isPassword
                error={errors.confirm}
              />
            </View>

            {/* Terms */}
            <TouchableOpacity
              style={styles.termsRow}
              onPress={() => setAgreed(v => !v)}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.checkbox,
                  {
                    backgroundColor: agreed ? colors.emerald : 'transparent',
                    borderColor: agreed ? colors.emerald : colors.border,
                  },
                ]}
              >
                {agreed && <Ionicons name="checkmark" size={12} color={Palette.bgDeep} />}
              </View>
              <Text style={[styles.termsText, { color: colors.textMuted }]}>
                I agree to{' '}
                <Text style={{ color: colors.emerald }}>Terms & Conditions</Text>
              </Text>
            </TouchableOpacity>
            {errors.agreed && (
              <Text style={{ color: Palette.error, fontSize: FontSize.xs }}>{errors.agreed}</Text>
            )}

            <Button label="Login" onPress={handleSignUp} loading={loading} size="lg" />
          </View>

          <View style={styles.loginRow}>
            <Text style={[styles.loginText, { color: colors.textMuted }]}>
              Already have an account?
            </Text>
            <Link href="/(auth)" asChild>
              <TouchableOpacity>
                <Text style={[styles.loginLink, { color: colors.emerald }]}> Log In</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: Spacing.xl, gap: Spacing.xl },
  logoArea: { alignItems: 'center', gap: Spacing.sm },
  logoIcon: {
    width: 60,
    height: 60,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appName: { fontSize: FontSize.xl, fontWeight: '800', letterSpacing: 1 },
  tagline: { fontSize: FontSize.sm },
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.xl,
    gap: Spacing.base,
  },
  cardTitle: { fontSize: FontSize.xl, fontWeight: '700' },
  fields: { gap: Spacing.md },
  termsRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  termsText: { fontSize: FontSize.sm, flex: 1 },
  loginRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  loginText: { fontSize: FontSize.sm },
  loginLink: { fontSize: FontSize.sm, fontWeight: '600' },
});
