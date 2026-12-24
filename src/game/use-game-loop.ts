import { Skia } from '@shopify/react-native-skia';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useFrameCallback, useSharedValue, type FrameInfo } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { OBSTACLES, PHYSICS } from './config';
import { autopilotShouldFlap } from './perf/autopilot';
import { PERF_BUILD, PERF_SEED, STRESS_SPRITE_COUNT } from './perf/flags';
import { createFrameStats, recordFrame } from './perf/frame-stats';
import { LAYER_COPIES, type Environment } from './rendering/environment';
import { writeBackground } from './rendering/write-background';
import { COLUMN_SPRITES, writeSprites, type BirdFrame } from './rendering/write-sprites';
import { writeStress } from './rendering/write-stress';
import { advanceWorld, interpolationAlpha } from './simulation/advance';
import type { GameEvent, World } from './simulation/types';
import { createWorld, pauseWorld, queueFlap } from './simulation/world';

/** Passed to `modify` to announce that a buffer was changed in place. */
function unchanged<T>(value: T): T {
  'worklet';
  return value;
}

function hiddenTransforms(count: number) {
  return Array.from({ length: count }, () => Skia.RSXform(0, 0, -10000, -10000));
}

function sendEvents(world: World, dispatch: (event: GameEvent) => void): void {
  'worklet';
  for (let i = 0; i < world.events.length; i++) {
    scheduleOnRN(dispatch, world.events[i]);
  }
  world.events.length = 0;
}

type Options = {
  dispatch: (event: GameEvent) => void;
  autopilot: boolean;
  stress: boolean;
  scenery: Environment['placements'];
};

/** Runs the simulation on the UI thread and fills the sprite buffers. */
export function useGameLoop({ dispatch, autopilot, stress, scenery }: Options) {
  const [initial] = useState(() => ({
    world: createWorld(PERF_BUILD ? PERF_SEED : Date.now()),
    stats: createFrameStats(),
    columns: hiddenTransforms(COLUMN_SPRITES + (stress ? STRESS_SPRITE_COUNT : 0)),
    bird: hiddenTransforms(4),
    birdFrame: [
      { translateX: -10000 },
      { translateY: -10000 },
      { rotate: 0 },
      { scaleX: 1 },
      { scaleY: 1 },
    ] as BirdFrame,
    far: hiddenTransforms(LAYER_COPIES),
    near: hiddenTransforms(LAYER_COPIES),
  }));
  const world = useSharedValue(initial.world);
  const stats = useSharedValue(initial.stats);
  const columns = useSharedValue(initial.columns);
  const bird = useSharedValue(initial.bird);
  const birdFrame = useSharedValue(initial.birdFrame);
  const far = useSharedValue(initial.far);
  const near = useSharedValue(initial.near);
  /** World units scrolled; only the background uses it. */
  const distance = useSharedValue(0);
  const stressSeconds = useSharedValue(0);
  const autopilotOn = useSharedValue(autopilot);

  useEffect(() => {
    autopilotOn.set(autopilot);
  }, [autopilot, autopilotOn]);

  const placements = useSharedValue(scenery);
  useEffect(() => {
    placements.set(scenery);
  }, [placements, scenery]);

  const draw = useCallback(
    (current: World) => {
      'worklet';
      const alpha = interpolationAlpha(current);
      writeSprites(current, columns.get(), bird.get(), birdFrame.get(), alpha);
      if (stress) writeStress(columns.get(), OBSTACLES.poolSize * 2, stressSeconds.get());
      writeBackground(far.get(), near.get(), placements.get(), distance.get());
      columns.modify(unchanged, true);
      bird.modify(unchanged, true);
      birdFrame.modify(unchanged, true);
      far.modify(unchanged, true);
      near.modify(unchanged, true);
    },
    [bird, birdFrame, columns, distance, far, near, placements, stress, stressSeconds]
  );

  const onFrame = useCallback(
    (frame: FrameInfo) => {
      'worklet';
      // The first frame after starting or resuming has no elapsed time.
      const intervalMs = frame.timeSincePreviousFrame;
      const current = world.get();
      if (intervalMs === null) {
        draw(current);
        return;
      }

      const startedAt = performance.now();
      if (autopilotOn.get() && autopilotShouldFlap(current)) queueFlap(current);
      advanceWorld(current, intervalMs / 1000);
      // The scenery stands still once the run is over or paused.
      if (current.phase === 'ready' || current.phase === 'playing') {
        const seconds = Math.min(intervalMs / 1000, PHYSICS.maxFrameSeconds);
        distance.set(distance.get() + seconds * OBSTACLES.scrollSpeed);
      }
      if (stress) stressSeconds.set(stressSeconds.get() + intervalMs / 1000);
      draw(current);
      if (PERF_BUILD) recordFrame(stats.get(), intervalMs, performance.now() - startedAt);
      sendEvents(current, dispatch);
    },
    [autopilotOn, dispatch, distance, draw, stats, stress, stressSeconds, world]
  );

  const frameCallback = useFrameCallback(onFrame);

  useEffect(() => {
    const pause = () => {
      'worklet';
      const current = world.get();
      pauseWorld(current);
      draw(current);
      sendEvents(current, dispatch);
    };

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        frameCallback.setActive(true);
      } else {
        frameCallback.setActive(false);
        scheduleOnUI(pause);
      }
    });
    return () => subscription.remove();
  }, [dispatch, draw, frameCallback, world]);

  return { world, stats, columns, bird, birdFrame, far, near };
}
