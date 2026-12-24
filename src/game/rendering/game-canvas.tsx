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
import type { SpriteSheet } from './sprite-sheet';

const SAMPLING = { filter: FilterMode.Linear };
/** Hides columns entering from the side; extends well above and below. */
const PLAYFIELD = { x: 0, y: -1000, width: WORLD.width, height: 3000 };

type Props = {
  sheet: SpriteSheet;
  columnSprites: SkRect[];
  columns: SharedValue<SkRSXform[]>;
  birdSprites: SkRect[];
  bird: SharedValue<SkRSXform[]>;
};

/** Draws the game. It does not re-render during play; only the buffers change. */
export const GameCanvas = memo(function GameCanvas({
  sheet,
  columnSprites,
  columns,
  birdSprites,
  bird,
}: Props) {
  const animals = useImage(require('@/assets/game/animals.png'));
  const { width, height } = useWindowDimensions();
  const { scale, offsetX, offsetY } = fitWorld(width, height);

  return (
    <Canvas style={StyleSheet.absoluteFill} opaque>
      <Fill color="#8ecae6" />
      <Group transform={[{ translateX: offsetX }, { translateY: offsetY }, { scale }]}>
        <Group clip={PLAYFIELD}>
          <Atlas
            image={sheet.image}
            sprites={columnSprites}
            transforms={columns}
            sampling={SAMPLING}
          />
          <Rect x={0} y={WORLD.groundY} width={WORLD.width} height={1000} color="#e9c46a" />
          <Atlas image={animals} sprites={birdSprites} transforms={bird} sampling={SAMPLING} />
        </Group>
      </Group>
    </Canvas>
  );
});
