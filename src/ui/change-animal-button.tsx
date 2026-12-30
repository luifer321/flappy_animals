import { router } from 'expo-router';
import { useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions } from 'react-native';

import { WORLD } from '@/game/config';
import type { GameStore } from '@/game/game-store';
import { fitWorld } from '@/game/rendering/layout';

function openSelection() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/**
 * Leads back to the selection screen. It only shows before a run, so that it
 * cannot be hit while playing and never skips the ad between games.
 */
export function ChangeAnimalButton({ store }: { store: GameStore }) {
  const { phase } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const { width, height } = useWindowDimensions();
  const { scale, offsetY } = fitWorld(width, height);
  if (phase !== 'ready') return null;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        { top: offsetY + WORLD.groundY * scale + 12 },
        pressed && styles.pressed,
      ]}
      onPress={openSelection}
      testID="change-animal"
      accessibilityRole="button">
      <Text style={styles.text}>Change animal</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    alignSelf: 'center',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  pressed: {
    opacity: 0.7,
  },
  text: {
    fontSize: 18,
    fontWeight: '700',
    color: '#16324f',
  },
});
