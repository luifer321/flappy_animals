import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import { AdLinks } from '@/ui/ad-links';
import { ChangeAnimalButton } from '@/ui/change-animal-button';
import { Hud } from '@/ui/hud';

import type { AnimalName } from './animal-choice';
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
  animalName: AnimalName;
  autopilot: boolean;
  stress: boolean;
  onToggleAutopilot: () => void;
  onToggleStress: () => void;
};

function Game({ animalName, autopilot, stress, onToggleAutopilot, onToggleStress }: Props) {
  const [store] = useState(createGameStore);
  const [columnSprites] = useState(() => [
    ...Array.from({ length: COLUMN_SPRITES }, (_, i) => (i % 2 === 0 ? COLUMN_TOP : COLUMN_BOTTOM)),
    ...Array.from({ length: stress ? STRESS_SPRITE_COUNT : 0 }, () => STRESS_DOT),
  ]);
  // Each restart shows the other environment.
  const [run, setRun] = useState(0);
  useEffect(() => {
    let phase = store.getSnapshot().phase;
    return store.subscribe(() => {
      const next = store.getSnapshot().phase;
      if (next === 'ready' && phase !== 'ready') setRun((count) => count + 1);
      phase = next;
    });
  }, [store]);
  const animal = ANIMALS.find(({ name }) => name === animalName) ?? ANIMALS[0];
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
    onAdBreak: store.setAdBreak,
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
      <ChangeAnimalButton store={store} />
      <AdLinks store={store} />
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

export function GameScreen({ animalName }: { animalName: AnimalName }) {
  const [autopilot, setAutopilot] = useState(false);
  const [stress, setStress] = useState(false);

  return (
    <Game
      // The sprite buffers have a fixed size, so changing it starts a new game.
      key={stress ? 'stress' : 'normal'}
      animalName={animalName}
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
