import { openBrowserAsync } from 'expo-web-browser';
import { useSyncExternalStore } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PRIVACY_POLICY_URL, SUPPORT_EMAIL } from '@/ads/links';
import type { GameStore } from '@/game/game-store';

async function openPrivacyPolicy(url: string) {
  try {
    await openBrowserAsync(url);
  } catch {
    Alert.alert('Privacy policy', `Read it at ${url}`);
  }
}

async function reportAd(email: string) {
  try {
    await Linking.openURL(`mailto:${email}?subject=${encodeURIComponent('Report an ad')}`);
  } catch {
    Alert.alert('Report an ad', `Email us at ${email}`);
  }
}

/**
 * Privacy policy and ad reporting, which the stores require inside the app. They
 * sit at the top, away from where players tap, and hide during a run.
 */
export function AdLinks({ store }: { store: GameStore }) {
  const { phase, adBreak } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const insets = useSafeAreaInsets();
  if (adBreak || (phase !== 'ready' && phase !== 'gameOver')) return null;

  return (
    <View style={[styles.column, { top: insets.top + 16 }]}>
      {PRIVACY_POLICY_URL && (
        <Pressable
          style={styles.button}
          onPress={() => void openPrivacyPolicy(PRIVACY_POLICY_URL!)}
          testID="privacy-policy"
          accessibilityRole="link">
          <Text style={styles.text}>Privacy</Text>
        </Pressable>
      )}
      {SUPPORT_EMAIL && (
        <Pressable
          style={styles.button}
          onPress={() => void reportAd(SUPPORT_EMAIL!)}
          testID="report-ad"
          accessibilityRole="link">
          <Text style={styles.text}>Report an ad</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  column: {
    position: 'absolute',
    right: 12,
    alignItems: 'flex-end',
    gap: 8,
    pointerEvents: 'box-none',
  },
  button: {
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 8,
    paddingHorizontal: 12,
    minHeight: 44,
    justifyContent: 'center',
  },
  text: {
    color: '#16324f',
    fontWeight: '600',
  },
});
