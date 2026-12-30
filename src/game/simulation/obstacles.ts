import { BIRD, DIFFICULTY, OBSTACLES, STAGES, WORLD } from '../config';
import { nextGapCentre, stageIndexFor } from './difficulty';
import type { World } from './types';

/**
 * Speeds up towards the stage of the first column that can still touch the bird,
 * so nothing changes while the last column of a stage is still in play.
 */
function updateSpeed(world: World, dt: number): void {
  'worklet';
  let nearest = Infinity;
  let column = -1;
  for (let i = 0; i < world.obstacles.length; i++) {
    const obstacle = world.obstacles[i];
    const right = obstacle.x + OBSTACLES.width - OBSTACLES.hitInset;
    if (obstacle.active && right > BIRD.x - BIRD.hitRadius && obstacle.x < nearest) {
      nearest = obstacle.x;
      column = obstacle.column;
    }
  }
  if (column === -1) return;
  const target = STAGES[stageIndexFor(column)].speed;
  world.speed = Math.min(target, world.speed + DIFFICULTY.speedRamp * dt);
}

/** Moves the pool, frees columns that left the screen and reuses them ahead. */
export function updateObstacles(world: World, dt: number): void {
  'worklet';
  updateSpeed(world, dt);

  const obstacles = world.obstacles;
  let rightmost = -Infinity;
  let freeIndex = -1;

  for (let i = 0; i < obstacles.length; i++) {
    const obstacle = obstacles[i];
    if (obstacle.active) {
      obstacle.x -= world.speed * dt;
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
  const stage = STAGES[stageIndexFor(world.nextColumn)];
  const x = rightmost === -Infinity ? OBSTACLES.firstX : rightmost + stage.spacing;
  const centre = nextGapCentre(world);
  obstacle.active = true;
  obstacle.passed = false;
  obstacle.x = x;
  obstacle.prevX = x;
  obstacle.gapTop = centre - stage.gapHeight / 2;
  obstacle.gapHeight = stage.gapHeight;
  obstacle.column = world.nextColumn;
  world.gapCentre = centre;
  world.nextColumn += 1;
}
