import { BIRD, OBSTACLES, STAGES, WORLD } from '../config';
import type { World } from '../simulation/types';

/** Plays the game on its own so performance runs can be repeated hands-free. */
export function autopilotShouldFlap(world: World): boolean {
  'worklet';
  if (world.phase === 'ready' || world.phase === 'gameOver') return true;
  if (world.phase !== 'playing') return false;

  let nextX = Infinity;
  // With no column in sight it hovers around the middle.
  let gapBottom = (WORLD.groundY + STAGES[0].gapHeight) / 2;
  for (let i = 0; i < world.obstacles.length; i++) {
    const obstacle = world.obstacles[i];
    const behind = obstacle.x + OBSTACLES.width < BIRD.x - BIRD.hitRadius;
    if (obstacle.active && !behind && obstacle.x < nextX) {
      nextX = obstacle.x;
      gapBottom = obstacle.gapTop + obstacle.gapHeight;
    }
  }
  return world.birdY > gapBottom - 32 && world.birdVelocity > -60;
}
