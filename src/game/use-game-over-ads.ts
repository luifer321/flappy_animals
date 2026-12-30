import { useEffect, useRef } from 'react';
import type { SharedValue } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

import { getAdMobService } from '@/ads';

import type { GameEvent, World } from './simulation/types';
import { queueFlap, setRestartHeld } from './simulation/world';

type Options = {
  world: SharedValue<World>;
  enabled: boolean;
};

/**
 * Holds Game Over restarts so an interstitial can run on the JS thread.
 * The simulation never talks to AdMob; it only emits restartRequested.
 */
export function useGameOverAds({ world, enabled }: Options) {
  const handlingRestart = useRef(false);
  const recordedGameOver = useRef(false);

  useEffect(() => {
    const held = enabled;
    scheduleOnUI(() => {
      'worklet';
      setRestartHeld(world.get(), held);
    });
  }, [enabled, world]);

  return (event: GameEvent) => {
    if (!enabled) return;

    if (event.type === 'phase' && event.phase === 'gameOver') {
      if (recordedGameOver.current) return;
      recordedGameOver.current = true;
      void getAdMobService().recordCompletedGame();
      return;
    }

    if (event.type === 'phase' && event.phase === 'ready') {
      recordedGameOver.current = false;
      handlingRestart.current = false;
      scheduleOnUI(() => {
        'worklet';
        setRestartHeld(world.get(), true);
      });
      return;
    }

    if (event.type !== 'restartRequested' || handlingRestart.current) return;
    handlingRestart.current = true;

    void getAdMobService()
      .maybeShowInterstitial()
      .catch(() => 'skipped' as const)
      .then(() => {
        scheduleOnUI(() => {
          'worklet';
          const current = world.get();
          setRestartHeld(current, false);
          queueFlap(current);
        });
      });
  };
}
