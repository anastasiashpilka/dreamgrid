import Button from '@/components/ui/Button';
import { Palette, Radius } from '@/constants/Theme';
import { useTheme } from '@/context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { File, Paths } from 'expo-file-system';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const { width: SCREEN_W } = Dimensions.get('window');

const HF_TOKEN = process.env.EXPO_PUBLIC_HF_TOKEN ?? '';
const HF_MODEL = 'black-forest-labs/FLUX.1-schnell';
const HF_URL = `https://router.huggingface.co/hf-inference/models/${HF_MODEL}`;

/** Generate image via HF Inference API → saves to local file, returns file URI */
async function generateImage(prompt: string): Promise<string> {
  const res = await fetch(HF_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${HF_TOKEN}`,
      'Content-Type': 'application/json',
      'Accept': 'image/jpeg',
    },
    body: JSON.stringify({ inputs: prompt }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`HF error ${res.status}: ${errText.slice(0, 100)}`);
  }

  // Read response as arraybuffer → write bytes to local cache file
  const buffer = await res.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  const file = new File(Paths.cache, `ai_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`);
  file.write(bytes);

  return file.uri;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  onSelectImage: (uri: string, prompt: string) => void;
  initialPrompt?: string;
  category?: string;
}

function ImageVariant({
  prompt,
  isSelected,
  onSelect,
  onReady,
}: {
  prompt: string;
  isSelected: boolean;
  onSelect: () => void;
  onReady: (fileUri: string) => void;
}) {
  const [fileUri, setFileUri] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const { colors } = useTheme();

  useEffect(() => {
    mountedRef.current = true;
    setFileUri(null);
    setErrorMsg(null);

    generateImage(prompt)
      .then(uri => {
        if (mountedRef.current) {
          setFileUri(uri);
          onReady(uri);
        }
      })
      .catch(e => {
        if (mountedRef.current) {
          setErrorMsg(String(e?.message ?? e));
        }
      });

    return () => { mountedRef.current = false; };
  }, [prompt]);

  return (
    <TouchableOpacity
      onPress={onSelect}
      style={[styles.variantCard, { borderColor: isSelected ? Palette.emerald400 : colors.border }]}
    >
      {fileUri && (
        <Image source={{ uri: fileUri }} style={styles.img} resizeMode="cover" />
      )}
      {!fileUri && !errorMsg && (
        <View style={styles.loaderOverlay}>
          <ActivityIndicator color={Palette.emerald400} />
          <Text style={styles.loaderText}>Generating...</Text>
        </View>
      )}
      {errorMsg && (
        <View style={styles.loaderOverlay}>
          <Ionicons name="alert-circle-outline" size={22} color="#ef4444" />
          <Text
            style={[styles.loaderText, { color: '#ef4444', textAlign: 'center', fontSize: 9, paddingHorizontal: 8 }]}
            numberOfLines={5}
          >
            {errorMsg}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function AIModal({ visible, onClose, onSelectImage, initialPrompt = '', category }: Props) {
  const { colors } = useTheme();
  const [tab, setTab] = useState<'build' | 'results'>('build');
  const [customText, setCustomText] = useState(initialPrompt);
  const [prompts, setPrompts] = useState<string[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [readyCount, setReadyCount] = useState(0);
  const generatedUris = useRef<Record<number, string>>({});

  const allReady = prompts.length > 0 && readyCount >= prompts.length;

  const handleGenerate = useCallback(() => {
    if (!customText.trim()) return;

    const base = customText.trim();
    const suffix = category ? `, ${category} style` : '';

    const p1 = `${base}${suffix}, high quality, detailed`;
    const p2 = `${base}${suffix}, vibrant colors, professional`;

    generatedUris.current = {};
    setReadyCount(0);
    setPrompts([p1, p2]);
    setSelectedIdx(0);
    setTab('results');
  }, [customText, category]);

  const handleClose = () => {
    setTab('build');
    setPrompts([]);
    setReadyCount(0);
    generatedUris.current = {};
    onClose();
  };

  const handleSelect = () => {
    const uri = generatedUris.current[selectedIdx];
    if (uri) {
      onSelectImage(uri, customText);
      handleClose();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.container, { backgroundColor: colors.card }]}>

          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.text }]}>AI Image Studio</Text>
            <TouchableOpacity onPress={handleClose}>
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {tab === 'build' ? (
              <View style={styles.section}>
                <Text style={[styles.label, { color: colors.textMuted }]}>DESCRIBE YOUR VISION</Text>
                <TextInput
                  value={customText}
                  onChangeText={setCustomText}
                  placeholder="e.g. A dream home with a pool, bathed in warm sunset light..."
                  placeholderTextColor={colors.textMuted}
                  multiline
                  style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
                />
                <TouchableOpacity style={styles.genBtn} onPress={handleGenerate}>
                  <LinearGradient colors={[Palette.emerald400, Palette.emerald700]} style={styles.genGradient}>
                    <Text style={styles.genText}>Generate 2 Variants</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.resultsWrap}>
                <View style={styles.grid}>
                  {prompts.map((p, i) => (
                    <ImageVariant
                      key={p}
                      prompt={p}
                      isSelected={selectedIdx === i}
                      onSelect={() => setSelectedIdx(i)}
                      onReady={(uri) => {
                        generatedUris.current[i] = uri;
                        setReadyCount(c => c + 1);
                      }}
                    />
                  ))}
                </View>

                {prompts.length > 0 && (
                  <>
                    <Button
                      label="Use This Image"
                      onPress={handleSelect}
                      disabled={!generatedUris.current[selectedIdx]}
                      style={{ marginTop: 25, width: '100%' }}
                    />
                    <TouchableOpacity onPress={() => { setTab('build'); setReadyCount(0); setPrompts([]); }} style={styles.retryBtn}>
                      <Ionicons name="refresh" size={16} color={Palette.emerald400} />
                      <Text style={styles.retryText}>Try a different prompt</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            )}
          </ScrollView>

          {/* Full-screen loading overlay — visible while images are generating */}
          {tab === 'results' && !allReady && (
            <View style={styles.genOverlay} pointerEvents="none">
              <View style={[styles.genOverlayCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <ActivityIndicator size="large" color={Palette.emerald400} />
                <Text style={[styles.genOverlayTitle, { color: colors.text }]}>Creating your visions…</Text>
                <Text style={[styles.genOverlayCount, { color: colors.textMuted }]}>
                  {readyCount} of {prompts.length} ready
                </Text>
              </View>
            </View>
          )}

        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, marginTop: 50, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl },
  header: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '800' },
  content: { padding: 20 },
  section: { gap: 10 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 5 },
  input: { borderWidth: 1, borderRadius: 12, padding: 15, minHeight: 120, textAlignVertical: 'top', fontSize: 16 },
  genBtn: { borderRadius: 15, overflow: 'hidden', marginTop: 10 },
  genGradient: { paddingVertical: 18, alignItems: 'center' },
  genText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  resultsWrap: { alignItems: 'center', width: '100%' },
  grid: { flexDirection: 'row', gap: 12, flexWrap: 'wrap', justifyContent: 'center' },
  variantCard: { width: (SCREEN_W - 52) / 2, aspectRatio: 1, borderRadius: 12, borderWidth: 3, overflow: 'hidden', backgroundColor: '#000', position: 'relative' },
  img: { width: '100%', height: '100%' },
  loaderOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' },
  loaderText: { color: Palette.emerald400, fontSize: 10, marginTop: 5, fontWeight: 'bold' },
  retryBtn: { marginTop: 20, flexDirection: 'row', alignItems: 'center', gap: 6 },
  retryText: { color: Palette.emerald400, fontWeight: 'bold' },

  // Generation overlay
  genOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
  },
  genOverlayCard: {
    width: '72%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 14,
  },
  genOverlayTitle: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  genOverlayCount: { fontSize: 13, textAlign: 'center' },
});
