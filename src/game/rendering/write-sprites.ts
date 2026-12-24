import type { SkRSXform } from '@shopify/react-native-skia';

import { BIRD, OBSTACLES } from '../config';
import type { World } from '../simulation/types';
import { ANIMAL_HALF_SIZE, ANIMAL_SCALE } from './animals';
import { TEXTURE_SCALE } from './sprite-sheet';
import { wingAngle } from './wing';

const SPRITE_SCALE = 1 / TEXTURE_SCALE;

/** Obstacle slot i owns transforms 2i (top column) and 2i + 1 (bottom column). */
export const COLUMN_SPRITES = OBSTACLES.poolSize * 2;

export function hideSprite(transform: SkRSXform): void {
  'worklet';
  transform.set(0, 0, -10000, -10000);
}

/**
 * Updates the existing transforms in place, placing everything between the
 * previous and the current physics step.
 */
export function writeSprites(
  world: World,
  columns: SkRSXform[],
  bird: SkRSXform[],
  pivot: { x: number; y: number },
  alpha: number
): void {
  'worklet';
  for (let i = 0; i < world.obstacles.length; i++) {
    const obstacle = world.obstacles[i];
    const top = columns[i * 2];
    const bottom = columns[i * 2 + 1];
    if (!obstacle.active) {
      hideSprite(top);
      hideSprite(bottom);
      continue;
    }
    const x = obstacle.prevX + (obstacle.x - obstacle.prevX) * alpha;
    top.set(SPRITE_SCALE, 0, x, obstacle.gapTop - OBSTACLES.spriteHeight);
    bottom.set(SPRITE_SCALE, 0, x, obstacle.gapTop + OBSTACLES.gapHeight);
  }

  const y = world.prevBirdY + (world.birdY - world.prevBirdY) * alpha;
  const left = BIRD.x - ANIMAL_HALF_SIZE;
  const top = y - ANIMAL_HALF_SIZE;
  bird[0].set(ANIMAL_SCALE, 0, left, top);

  // Rotate the wing about its pivot: the pivot itself must not move.
  const angle = wingAngle(world.phase, world.phaseTime, world.birdVelocity);
  const cos = ANIMAL_SCALE * Math.cos(angle);
  const sin = ANIMAL_SCALE * Math.sin(angle);
  bird[1].set(
    cos,
    sin,
    left + pivot.x * ANIMAL_SCALE - (cos * pivot.x - sin * pivot.y),
    top + pivot.y * ANIMAL_SCALE - (sin * pivot.x + cos * pivot.y)
  );
}
