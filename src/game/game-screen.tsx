import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import { Hud } from '@/ui/hud';

import { createGameStore } from './game-store';
import { useFlapGesture } from './input/use-flap-gesture';
import { PERF_BUILD, STRESS_SPRITE_COUNT } from './perf/flags';
import { PerfPanel } from './perf/perf-panel';
import { ANIMALS } from './rendering/animals';
import { GameCanvas } from './rendering/game-canvas';
import { createSpriteSheet } from './rendering/sprite-sheet';
import { COLUMN_SPRITES } from './rendering/write-sprites';
import { useGameLoop } from './use-game-loop';

type Props = {
  autopilot: boolean;
  stress: boolean;
  onToggleAutopilot: () => void;
  onToggleStress: () => void;
};

function Game({ autopilot, stress, onToggleAutopilot, onToggleStress }: Props) {
  const [store] = useState(createGameStore);
  const [sheet] = useState(createSpriteSheet);
  const [columnSprites] = useState(() => [
    ...Array.from({ length: COLUMN_SPRITES }, (_, i) =>
      i % 2 === 0 ? sheet.columnTop : sheet.columnBottom
    ),
    ...Array.from({ length: stress ? STRESS_SPRITE_COUNT : 0 }, () => sheet.stressDot),
  ]);
  // Preview until the selection screen exists: each restart shows the next animal.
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

  const { world, stats, columns, bird } = useGameLoop({
    dispatch: store.dispatch,
    autopilot,
    stress,
    wingPivot: animal.pivot,
  });
  const gesture = useFlapGesture(world);

  return (
    <View style={styles.fill}>
      <GestureDetector gesture={gesture}>
        <View style={styles.fill} collapsable={false}>
          <GameCanvas
            sheet={sheet}
            columnSprites={columnSprites}
            columns={columns}
            birdSprites={animal.sprites}
            bird={bird}
          />
        </View>
      </GestureDetector>
      <Hud store={store} />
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
