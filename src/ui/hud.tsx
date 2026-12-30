import { useSyncExternalStore } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WORLD } from '@/game/config';
import type { GameStore, HudState } from '@/game/game-store';
import { fitWorld } from '@/game/rendering/layout';

function message({ phase, score, adBreak }: HudState): string | null {
  if (phase === 'ready') return 'Tap to jump';
  if (phase === 'paused') return 'Paused. Tap to resume';
  if (phase === 'gameOver' && adBreak) return `Game over\nScore ${score}`;
  if (phase === 'gameOver') return `Game over\nScore ${score}\nTap to restart`;
  return null;
}

/** Score and prompts. Touches pass through to the game. */
export function Hud({ store }: { store: GameStore }) {
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { scale, offsetY } = fitWorld(width, height);
  // While paused the prompt sits on the ground, so the bird stays visible.
  const pausedStyle = state.phase === 'paused' && [
    styles.onGround,
    { top: offsetY + WORLD.groundY * scale + 8 },
  ];
  const text = message(state);

  return (
    <View style={styles.root}>
      <Text style={[styles.score, { top: insets.top + 16 }]} accessibilityLabel="Score">
        {state.score}
      </Text>
      {text && <Text style={[styles.message, pausedStyle]}>{text}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'none',
  },
  score: {
    position: 'absolute',
    fontSize: 56,
    fontWeight: '800',
    color: '#16324f',
    fontVariant: ['tabular-nums'],
  },
  message: {
    // Keeps the prompt clear of the waiting bird, which sits just above centre.
    marginTop: 160,
    fontSize: 24,
    lineHeight: 36,
    fontWeight: '700',
    textAlign: 'center',
    color: '#16324f',
    backgroundColor: 'rgba(255,255,255,0.85)',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 16,
    overflow: 'hidden',
  },
  onGround: {
    position: 'absolute',
    marginTop: 0,
    fontSize: 20,
    lineHeight: 28,
    paddingVertical: 8,
  },
});
