import type { SkRSXform } from '@shopify/react-native-skia';

import { BIRD, OBSTACLES } from '../config';
import type { World } from '../simulation/types';
import { ANIMAL_HALF_SIZE, ANIMAL_SCALE } from './animals';
import { COLUMN_OVERHANG, COLUMN_SCALE } from './environment';
import { poseFor } from './pose';

/** Places the bird's sprite: moved, turned and stretched as one. */
export type BirdFrame = [
  { translateX: number },
  { translateY: number },
  { rotate: number },
  { scaleX: number },
  { scaleY: number },
];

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
  frame: BirdFrame,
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
    const x = obstacle.prevX + (obstacle.x - obstacle.prevX) * alpha - COLUMN_OVERHANG;
    top.set(COLUMN_SCALE, 0, x, obstacle.gapTop - OBSTACLES.spriteHeight);
    bottom.set(COLUMN_SCALE, 0, x, obstacle.gapTop + OBSTACLES.gapHeight);
  }

  const y = world.prevBirdY + (world.birdY - world.prevBirdY) * alpha;
  const pose = poseFor(world.phase, world.phaseTime, world.birdVelocity);

  // One sprite per pose; only the current one is on screen.
  for (let i = 0; i < bird.length; i++) {
    if (i === pose.sprite) {
      bird[i].set(ANIMAL_SCALE, 0, -ANIMAL_HALF_SIZE, -ANIMAL_HALF_SIZE);
    } else {
      hideSprite(bird[i]);
    }
  }
  frame[0].translateX = BIRD.x;
  frame[1].translateY = y + pose.offsetY;
  frame[2].rotate = pose.angle;
  frame[3].scaleX = pose.scaleX;
  frame[4].scaleY = pose.scaleY;
}
