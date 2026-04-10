import ProgressBar from '@/components/ui/ProgressBar';
import { FontSize, Palette, Radius, Spacing } from '@/constants/Theme';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useTrackers } from '@/hooks/useTrackers';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import {
  cancelDailyReminder,
  getDailyReminderEnabled,
  notifyReminderEnabled,
  scheduleDailyReminder,
} from '@/services/notificationService';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

export default function AccountScreen() {
  const { colors, isDark, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();
  const { trackers } = useTrackers();

  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [dailyReminder, setDailyReminder] = useState(false);

  // Load persisted avatar from local storage on login
  useEffect(() => {
    if (!user?.id) return;
    AsyncStorage.getItem(`@dreamgrid:avatar:${user.id}`)
      .then(uri => { if (uri) setAvatarUri(uri); })
      .catch(console.error);
  }, [user?.id]);

  useEffect(() => {
    getDailyReminderEnabled().then(setDailyReminder).catch(console.error);
  }, []);

  const handleToggleDailyReminder = async (value: boolean) => {
    setDailyReminder(value);
    if (value) {
      await scheduleDailyReminder(9, 0).catch(console.error);
      await notifyReminderEnabled().catch(console.error); // fires immediately so it's visible
    } else {
      await cancelDailyReminder().catch(console.error);
    }
  };

  const fullName = user?.user_metadata?.full_name ?? user?.email?.split('@')[0] ?? 'Dreamer';
  const email = user?.email ?? '';

  const totalGoals = trackers.length;
  const achieved = trackers.filter(t => t.completed).length;
  const overallProgress = totalGoals > 0
    ? Math.round(trackers.reduce((s, t) => s + t.progress, 0) / totalGoals)
    : 0;

  const handlePickAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0] && user) {
      const pickedUri = result.assets[0].uri;
      setAvatarUri(pickedUri); // show immediately
      setAvatarUploading(true);
      try {
        // Write picked image to permanent documents directory
        const destFile = new File(Paths.document, `avatar_${user.id}.jpg`);
        const response = await fetch(pickedUri);
        const buffer = await response.arrayBuffer();
        destFile.write(new Uint8Array(buffer));
        await AsyncStorage.setItem(`@dreamgrid:avatar:${user.id}`, destFile.uri);
        setAvatarUri(destFile.uri);
      } catch (e) {
        console.error('[Avatar] save failed:', e);
      } finally {
        setAvatarUploading(false);
      }
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: signOut },
    ]);
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Profile hero */}
        <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <LinearGradient
            colors={[Palette.emerald900 + '66', 'transparent']}
            style={StyleSheet.absoluteFill}
          />

          {/* Avatar */}
          <View style={styles.avatarRow}>
            <TouchableOpacity onPress={handlePickAvatar} activeOpacity={0.85} disabled={avatarUploading}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatarPlaceholder, { backgroundColor: colors.emerald }]}>
                  <Text style={styles.avatarInitial}>{fullName[0]?.toUpperCase()}</Text>
                </View>
              )}
              <View style={[styles.avatarBadge, { backgroundColor: colors.card }]}>
                {avatarUploading
                  ? <ActivityIndicator size="small" color={colors.emerald} style={{ transform: [{ scale: 0.6 }] }} />
                  : <Ionicons name="camera" size={11} color={colors.emerald} />}
              </View>
            </TouchableOpacity>

            <View style={styles.heroInfo}>
              <Text style={[styles.heroName, { color: colors.text }]}>{fullName}</Text>
              <Text style={[styles.heroEmail, { color: colors.textMuted }]}>{email}</Text>
              <View style={[styles.roleBadge, { backgroundColor: colors.emerald + '22' }]}>
                <Ionicons name="star" size={11} color={colors.emerald} />
                <Text style={[styles.heroRole, { color: colors.emerald }]}>Dream Achiever</Text>
              </View>
            </View>
          </View>

          {/* Stats row */}
          <View style={[styles.statsRow, { borderTopColor: colors.border }]}>
            {[
              { label: 'Goals', value: totalGoals, color: colors.text },
              { label: 'Achieved', value: achieved, color: Palette.gold },
              { label: 'Progress', value: `${overallProgress}%`, color: colors.emerald },
            ].map((s, i, arr) => (
              <React.Fragment key={s.label}>
                <View style={styles.statItem}>
                  <Text style={[styles.statNum, { color: s.color }]}>{s.value}</Text>
                  <Text style={[styles.statLabel, { color: colors.textMuted }]}>{s.label}</Text>
                </View>
                {i < arr.length - 1 && <View style={[styles.statDiv, { backgroundColor: colors.border }]} />}
              </React.Fragment>
            ))}
          </View>

          {/* Overall bar */}
          <View style={styles.overallBar}>
            <View style={styles.overallBarRow}>
              <Text style={[styles.overallLabel, { color: colors.textMuted }]}>Overall Progress</Text>
              <Text style={[styles.overallPct, { color: colors.emerald }]}>{overallProgress}%</Text>
            </View>
            <ProgressBar progress={overallProgress} height={5} />
          </View>
        </View>

        {/* ── Appearance ── */}
        <SectionHeader label="Appearance" colors={colors} />
        <View style={[styles.settingsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.settingRow, { borderBottomColor: 'transparent' }]}>
            <View style={[styles.settingIcon, { backgroundColor: colors.emerald + '22' }]}>
              <Ionicons name={isDark ? 'moon' : 'sunny'} size={16} color={colors.emerald} />
            </View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>Dark Mode</Text>
            <View style={{ flex: 1 }} />
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.border, true: colors.emerald + '88' }}
              thumbColor={isDark ? colors.emerald : colors.textMuted}
              ios_backgroundColor={colors.border}
            />
          </View>
        </View>

        {/* ── Privacy & Security ── */}
        <SectionHeader label="Privacy" colors={colors} />
        <View style={[styles.settingsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <SettingRow icon="lock-closed-outline" label="Security" colors={colors} onPress={() => { }} />
          <SettingRow icon="shield-checkmark-outline" label="Privacy" colors={colors} onPress={() => { }} last />
        </View>

        {/* ── Notifications ── */}
        <SectionHeader label="Notifications" colors={colors} />
        <View style={[styles.settingsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.settingRow, { borderBottomColor: 'transparent' }]}>
            <View style={[styles.settingIcon, { backgroundColor: colors.emerald + '22' }]}>
              <Ionicons name="notifications-outline" size={16} color={colors.emerald} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>Daily Reminder</Text>
              <Text style={[styles.settingSubLabel, { color: colors.textMuted }]}>9:00 AM check-in every day</Text>
            </View>
            <Switch
              value={dailyReminder}
              onValueChange={handleToggleDailyReminder}
              trackColor={{ false: colors.border, true: colors.emerald + '88' }}
              thumbColor={dailyReminder ? colors.emerald : colors.textMuted}
              ios_backgroundColor={colors.border}
            />
          </View>
        </View>

        {/* ── Support ── */}
        <SectionHeader label="Support" colors={colors} />
        <View style={[styles.settingsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <SettingRow icon="help-circle-outline" label="Help & Support" colors={colors} onPress={() => { }} last />
        </View>

        {/* Sign out */}
        <TouchableOpacity
          style={[styles.signOutBtn, { backgroundColor: Palette.error + '18', borderColor: Palette.error + '44' }]}
          onPress={handleSignOut}
          activeOpacity={0.8}
        >
          <Ionicons name="log-out-outline" size={18} color={Palette.error} />
          <Text style={[styles.signOutText, { color: Palette.error }]}>Log Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionHeader({ label, colors }: { label: string; colors: ReturnType<typeof import('@/constants/Theme').getColors> }) {
  return (
    <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>{label}</Text>
  );
}

function SettingRow({
  icon,
  label,
  value,
  onPress,
  colors,
  last = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
  colors: ReturnType<typeof import('@/constants/Theme').getColors>;
  last?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[styles.settingRow, { borderBottomColor: last ? 'transparent' : colors.border }]}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.settingIcon, { backgroundColor: colors.emerald + '22' }]}>
        <Ionicons name={icon} size={16} color={colors.emerald} />
      </View>
      <Text style={[styles.settingLabel, { color: colors.text }]}>{label}</Text>
      <View style={{ flex: 1 }} />
      {value && <Text style={[styles.settingValue, { color: colors.textMuted }]}>{value}</Text>}
      {onPress && <Ionicons name="chevron-forward" size={14} color={colors.textMuted} style={{ marginLeft: 4 }} />}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { padding: Spacing.xl, gap: Spacing.base, paddingBottom: 32 },

  heroCard: {
    borderRadius: Radius.xl, borderWidth: 1,
    padding: Spacing.xl, gap: Spacing.lg, overflow: 'hidden',
  },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.base },
  avatar: { width: 72, height: 72, borderRadius: 36 },
  avatarPlaceholder: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontSize: FontSize.xxl, fontWeight: '800', color: Palette.bgDeep },
  avatarBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 22, height: 22, borderRadius: 11,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: Palette.bgDeep,
  },
  heroInfo: { flex: 1, gap: 4 },
  heroName: { fontSize: FontSize.lg, fontWeight: '800' },
  heroEmail: { fontSize: FontSize.sm },
  roleBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full },
  heroRole: { fontSize: FontSize.xs, fontWeight: '600' },

  statsRow: {
    flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center',
    paddingTop: Spacing.md, borderTopWidth: 1,
  },
  statItem: { alignItems: 'center', gap: 3 },
  statNum: { fontSize: FontSize.lg, fontWeight: '800' },
  statLabel: { fontSize: FontSize.xs },
  statDiv: { width: 1, height: 30 },

  overallBar: { gap: 6 },
  overallBarRow: { flexDirection: 'row', justifyContent: 'space-between' },
  overallLabel: { fontSize: FontSize.xs },
  overallPct: { fontSize: FontSize.xs, fontWeight: '700' },

  sectionLabel: {
    fontSize: FontSize.xs, fontWeight: '600',
    letterSpacing: 1, textTransform: 'uppercase',
    marginTop: Spacing.sm,
  },
  settingsCard: { borderRadius: Radius.lg, borderWidth: 1, overflow: 'hidden' },
  settingRow: {
    flexDirection: 'row', alignItems: 'center',
    padding: Spacing.base, gap: Spacing.md, borderBottomWidth: 1,
  },
  settingIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  settingLabel: { fontSize: FontSize.base, fontWeight: '500' },
  settingSubLabel: { fontSize: FontSize.xs, marginTop: 1 },
  settingValue: { fontSize: FontSize.sm },

  signOutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.sm, padding: Spacing.base,
    borderRadius: Radius.lg, borderWidth: 1, marginTop: Spacing.sm,
  },
  signOutText: { fontSize: FontSize.base, fontWeight: '600' },
});
