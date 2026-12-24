import {
  Atlas,
  Canvas,
  Fill,
  FilterMode,
  Group,
  Rect,
  useImage,
  type SkRect,
  type SkRSXform,
} from '@shopify/react-native-skia';
import { memo } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { WORLD } from '../config';
import { fitWorld } from './layout';
import type { BirdFrame } from './write-sprites';
import type { Environment } from './environment';

const SAMPLING = { filter: FilterMode.Linear };

/** Hides columns entering from the side; extends well above and below. */
const PLAYFIELD = { x: 0, y: -1000, width: WORLD.width, height: 3000 };

type Props = {
  environment: Environment;
  columnSprites: SkRect[];
  columns: SharedValue<SkRSXform[]>;
  birdSprites: SkRect[];
  bird: SharedValue<SkRSXform[]>;
  birdFrame: SharedValue<BirdFrame>;
  far: SharedValue<SkRSXform[]>;
  near: SharedValue<SkRSXform[]>;
};

/** Draws the game. It does not re-render during play; only the buffers change. */
export const GameCanvas = memo(function GameCanvas({
  environment,
  columnSprites,
  columns,
  birdSprites,
  bird,
  birdFrame,
  far,
  near,
}: Props) {
  const animals = useImage(require('@/assets/game/animals.png'));
  // Both themes stay loaded, so that switching never shows an empty frame.
  const images = {
    meadow: {
      columns: useImage(require('@/assets/game/meadow_columns.png')),
      far: useImage(require('@/assets/game/meadow_far.png')),
      near: useImage(require('@/assets/game/meadow_near.png')),
    },
    frosty: {
      columns: useImage(require('@/assets/game/frosty_columns.png')),
      far: useImage(require('@/assets/game/frosty_far.png')),
      near: useImage(require('@/assets/game/frosty_near.png')),
    },
  }[environment.name];
  const { width, height } = useWindowDimensions();
  const { scale, offsetX, offsetY } = fitWorld(width, height);

  return (
    <Canvas style={StyleSheet.absoluteFill} opaque>
      <Fill color={environment.sky} />
      <Group transform={[{ translateX: offsetX }, { translateY: offsetY }, { scale }]}>
        <Group clip={PLAYFIELD}>
          <Atlas image={images.far} sprites={environment.far} transforms={far} sampling={SAMPLING} />
          <Atlas
            image={images.near}
            sprites={environment.near}
            transforms={near}
            sampling={SAMPLING}
          />
          <Atlas
            image={images.columns}
            sprites={columnSprites}
            transforms={columns}
            sampling={SAMPLING}
          />
          <Rect x={0} y={WORLD.groundY} width={WORLD.width} height={1000} color={environment.ground} />
          <Group transform={birdFrame}>
            <Atlas image={animals} sprites={birdSprites} transforms={bird} sampling={SAMPLING} />
          </Group>
        </Group>
      </Group>
    </Canvas>
  );
});
