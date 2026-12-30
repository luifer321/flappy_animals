import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import { Hud } from '@/ui/hud';

import { createGameStore } from './game-store';
import { useFlapGesture } from './input/use-flap-gesture';
import { PERF_BUILD, STAGE_PICKER, STRESS_SPRITE_COUNT } from './perf/flags';
import { PerfPanel } from './perf/perf-panel';
import { StagePicker } from './perf/stage-picker';
import { ANIMALS } from './rendering/animals';
import { GameCanvas } from './rendering/game-canvas';
import { COLUMN_BOTTOM, COLUMN_TOP, ENVIRONMENTS, STRESS_DOT } from './rendering/environment';
import { COLUMN_SPRITES } from './rendering/write-sprites';
import type { GameEvent } from './simulation/types';
import { useGameLoop } from './use-game-loop';
import { useGameOverAds } from './use-game-over-ads';

type Props = {
  autopilot: boolean;
  stress: boolean;
  onToggleAutopilot: () => void;
  onToggleStress: () => void;
};

function Game({ autopilot, stress, onToggleAutopilot, onToggleStress }: Props) {
  const [store] = useState(createGameStore);
  const [columnSprites] = useState(() => [
    ...Array.from({ length: COLUMN_SPRITES }, (_, i) => (i % 2 === 0 ? COLUMN_TOP : COLUMN_BOTTOM)),
    ...Array.from({ length: stress ? STRESS_SPRITE_COUNT : 0 }, () => STRESS_DOT),
  ]);
  // Preview until the selection screen exists: each restart shows the next animal
  // and the other environment.
  const [run, setRun] = useState(0);
  useEffect(() => {
    let phase = store.getSnapshot().phase;
    return store.subscribe(() => {
      const next = store.getSnapshot().phase;
      if (next === 'ready' && phase !== 'ready') setRun((count) => count + 1);
      phase = next;
    });
  }, [store]);
  const animal = ANIMALS[run % ANIMALS.length];
  const environment = ENVIRONMENTS[run % ENVIRONMENTS.length];

  const adsHandlerRef = useRef<(event: GameEvent) => void>(() => {});
  const dispatch = useCallback(
    (event: GameEvent) => {
      store.dispatch(event);
      adsHandlerRef.current(event);
    },
    [store]
  );

  const { world, stats, columns, bird, birdFrame, far, near } = useGameLoop({
    dispatch,
    autopilot,
    stress,
    scenery: environment.placements,
  });
  const onAdEvent = useGameOverAds({
    world,
    enabled: !PERF_BUILD && !autopilot,
  });
  useEffect(() => {
    adsHandlerRef.current = onAdEvent;
  }, [onAdEvent]);
  const gesture = useFlapGesture(world);

  return (
    <View style={styles.fill}>
      <GestureDetector gesture={gesture}>
        <View style={styles.fill} collapsable={false}>
          <GameCanvas
            environment={environment}
            columnSprites={columnSprites}
            columns={columns}
            birdSprites={animal.sprites}
            bird={bird}
            birdFrame={birdFrame}
            far={far}
            near={near}
          />
        </View>
      </GestureDetector>
      <Hud store={store} />
      {STAGE_PICKER && <StagePicker world={world} />}
      {PERF_BUILD && (
        <PerfPanel
          stats={stats}
          autopilot={autopilot}
          stress={stress}
          onToggleAutopilot={onToggleAutopilot}
          onToggleStress={onToggleStress}
        />
      )}
    </View>
  );
}

export function GameScreen() {
  const [autopilot, setAutopilot] = useState(false);
  const [stress, setStress] = useState(false);

  return (
    <Game
      // The sprite buffers have a fixed size, so changing it starts a new game.
      key={stress ? 'stress' : 'normal'}
      autopilot={autopilot}
      stress={stress}
      onToggleAutopilot={() => setAutopilot((on) => !on)}
      onToggleStress={() => setStress((on) => !on)}
    />
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
