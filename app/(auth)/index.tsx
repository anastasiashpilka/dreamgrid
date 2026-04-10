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
import { Link } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { Palette, Spacing, FontSize, Radius } from '@/constants/Theme';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';

export default function LoginScreen() {
  const { colors } = useTheme();
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [pwError, setPwError] = useState('');

  const validate = () => {
    let ok = true;
    if (!email.includes('@')) { setEmailError('Valid email required'); ok = false; }
    else setEmailError('');
    if (password.length < 6) { setPwError('Min 6 characters'); ok = false; }
    else setPwError('');
    return ok;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await signIn(email, password);
    } catch (e: unknown) {
      Alert.alert('Login failed', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      {/* Gradient backdrop */}
      <LinearGradient
        colors={[Palette.emerald900 + '55', Palette.bgDeep]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.5 }}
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
          </View>

          {/* Card */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Welcome Back</Text>
            <Text style={[styles.cardSub, { color: colors.textMuted }]}>
              Start building your dreams today
            </Text>

            <View style={styles.fields}>
              <Input
                label="Email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="Enter your email"
                leftIcon="mail-outline"
                error={emailError}
              />
              <Input
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                leftIcon="lock-closed-outline"
                isPassword
                error={pwError}
              />
            </View>

            <Button label="Login" onPress={handleLogin} loading={loading} size="lg" />
          </View>

          {/* Sign up */}
          <View style={styles.signupRow}>
            <Text style={[styles.signupText, { color: colors.textMuted }]}>
              Already have an account?
            </Text>
            <Link href="/(auth)/signup" asChild>
              <TouchableOpacity>
                <Text style={[styles.signupLink, { color: colors.emerald }]}> Sign Up</Text>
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
  appName: { fontSize: FontSize.xxl, fontWeight: '800', letterSpacing: 1 },
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  cardTitle: { fontSize: FontSize.xl, fontWeight: '700' },
  cardSub: { fontSize: FontSize.sm, marginTop: -Spacing.sm },
  fields: { gap: Spacing.md },
  signupRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  signupText: { fontSize: FontSize.sm },
  signupLink: { fontSize: FontSize.sm, fontWeight: '600' },
});
