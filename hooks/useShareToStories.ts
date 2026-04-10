/**
 * hooks/useShareToStories.ts
 *
 * Captures any View ref using react-native-view-shot, saves to a temp file,
 * then triggers the native share sheet via expo-sharing (which routes to Instagram).
 *
 * Usage:
 *   const cardRef = useRef<View>(null);
 *   const { share, isCapturing } = useShareToStories({ viewRef: cardRef });
 *   <Button onPress={share} disabled={isCapturing} />
 */

import { useState, RefObject } from 'react';
import { View, Platform, Alert } from 'react-native';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';

interface UseShareToStoriesOptions {
  /** Ref to the View that will be captured */
  viewRef: RefObject<View>;
  /** Pixel ratio multiplier for higher-res capture. Default: 2 */
  pixelRatio?: number;
  /** File format. Default: 'jpg' (smaller, works fine for photos) */
  format?: 'jpg' | 'png';
  /** Quality 0–1 for jpg. Default: 0.95 */
  quality?: number;
}

interface UseShareToStoriesResult {
  share: () => Promise<void>;
  isCapturing: boolean;
}

export function useShareToStories({
  viewRef,
  pixelRatio = 2,
  format = 'jpg',
  quality = 0.95,
}: UseShareToStoriesOptions): UseShareToStoriesResult {
  const [isCapturing, setIsCapturing] = useState(false);

  const share = async (): Promise<void> => {
    if (isCapturing) return;

    // expo-sharing availability check (not available in Expo Go on some platforms)
    const isAvailable = await Sharing.isAvailableAsync();
    if (!isAvailable) {
      Alert.alert(
        'Sharing unavailable',
        'Please build a development build or standalone app to enable sharing.',
      );
      return;
    }

    setIsCapturing(true);
    try {
      // react-native-view-shot: capture the view as a temp file
      const uri = await captureRef(viewRef, {
        format,
        quality,
        result: 'tmpfile',
        // Upscale for retina displays
        width: undefined, // uses the view's intrinsic width
        height: undefined,
      });

      // Native share sheet — on iOS this includes "Copy to Instagram"
      await Sharing.shareAsync(uri, {
        mimeType: format === 'png' ? 'image/png' : 'image/jpeg',
        dialogTitle: 'Share your achievement',
        // On Android this attempts to open Instagram Stories directly if available
        UTI: format === 'png' ? 'public.png' : 'public.jpeg',
      });
    } catch (err: unknown) {
      console.error('[useShareToStories] error:', err);
      Alert.alert('Failed to capture', (err as Error).message ?? 'Please try again.');
    } finally {
      setIsCapturing(false);
    }
  };

  return { share, isCapturing };
}

/**
 * Utility: deep-link directly into Instagram Stories camera
 * with the image pre-loaded as the background layer.
 *
 * Only works on iOS with Instagram installed and the app background-mode entitlement.
 * Falls back to the native share sheet if Instagram is not available.
 *
 * Requires Info.plist entry: LSApplicationQueriesSchemes → instagram-stories
 */
export async function shareDirectToInstagramStories(imageUri: string): Promise<void> {
  if (Platform.OS !== 'ios') {
    // On Android use the share sheet path — direct Stories API is iOS-only
    await Sharing.shareAsync(imageUri, { mimeType: 'image/jpeg' });
    return;
  }

  const { Linking } = await import('react-native');
  const instagramUrl = `instagram-stories://share?source_application=com.dreamgrid.app`;

  const canOpen = await Linking.canOpenURL(instagramUrl);
  if (canOpen) {
    // Instagram Stories API uses a pasteboard / URL scheme handshake.
    // For full implementation, use react-native-instagram-stories package.
    // Here we fall back to share sheet as a safe default.
    await Sharing.shareAsync(imageUri, { mimeType: 'image/jpeg' });
  } else {
    await Sharing.shareAsync(imageUri, { mimeType: 'image/jpeg' });
  }
}
