import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

import { getAdMobService } from '@/ads';

import type { GameEvent, World } from './simulation/types';
import { setRestartHeld } from './simulation/world';

/** Lets a fast tapper stop before the ad appears, so it is not opened by accident. */
const AD_DELAY_MS = 1000;

type Options = {
  world: SharedValue<World>;
  enabled: boolean;
  /** Told when an ad is about to appear, and again when play can continue. */
  onAdBreak: (active: boolean) => void;
};

/**
 * Shows a due interstitial after Game Over and before the restart prompt. Taps
 * cannot restart until it is done; without a due ad that takes only a moment.
 * The simulation never talks to AdMob.
 */
export function useGameOverAds({ world, enabled, onAdBreak }: Options) {
  const handlingGameOver = useRef(false);

  useEffect(() => {
    const held = enabled;
    scheduleOnUI(() => {
      'worklet';
      setRestartHeld(world.get(), held);
    });
  }, [enabled, world]);

  const setHeld = (held: boolean) => {
    scheduleOnUI(() => {
      'worklet';
      setRestartHeld(world.get(), held);
    });
  };

  const beforeShow = async () => {
    onAdBreak(true);
    await new Promise((resolve) => setTimeout(resolve, AD_DELAY_MS));
    return AppState.currentState === 'active';
  };

  const runGameOver = async () => {
    try {
      const ads = getAdMobService();
      await ads.recordCompletedGame();
      await ads.maybeShowInterstitial(beforeShow);
    } catch {
      // Ads must never block a restart.
    } finally {
      onAdBreak(false);
      setHeld(false);
    }
  };

  return (event: GameEvent) => {
    if (!enabled || event.type !== 'phase') return;

    if (event.phase === 'gameOver' && !handlingGameOver.current) {
      handlingGameOver.current = true;
      void runGameOver();
    } else if (event.phase === 'ready') {
      handlingGameOver.current = false;
      setHeld(true);
    }
  };
}
