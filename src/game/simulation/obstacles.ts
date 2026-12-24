import { OBSTACLES, WORLD } from '../config';
import { nextRandom } from './random';
import type { World } from './types';

/** Moves the pool, frees columns that left the screen and reuses them ahead. */
export function updateObstacles(world: World, dt: number): void {
  'worklet';
  const obstacles = world.obstacles;
  let rightmost = -Infinity;
  let freeIndex = -1;

  for (let i = 0; i < obstacles.length; i++) {
    const obstacle = obstacles[i];
    if (obstacle.active) {
      obstacle.x -= OBSTACLES.scrollSpeed * dt;
      if (obstacle.x + OBSTACLES.width < -OBSTACLES.width) {
        obstacle.active = false;
      } else if (obstacle.x > rightmost) {
        rightmost = obstacle.x;
      }
    }
    if (!obstacle.active && freeIndex === -1) freeIndex = i;
  }

  // The next column is created once the last one is on screen, so it always
  // starts out of sight.
  if (freeIndex === -1 || rightmost > WORLD.width) return;

  const obstacle = obstacles[freeIndex];
  const x = rightmost === -Infinity ? OBSTACLES.firstX : rightmost + OBSTACLES.spacing;
  const range = WORLD.groundY - OBSTACLES.gapHeight - 2 * OBSTACLES.minColumn;
  obstacle.active = true;
  obstacle.passed = false;
  obstacle.x = x;
  obstacle.prevX = x;
  obstacle.gapTop = OBSTACLES.minColumn + nextRandom(world) * range;
}
