import { BIRD, OBSTACLES, PHYSICS, RESTART_DELAY_SECONDS, WORLD } from '../config';
import { birdHitsObstacle } from './collision';
import { updateObstacles } from './obstacles';
import type { World } from './types';
import { applyAction, resetRun } from './world';

function applyGravity(world: World, dt: number): void {
  'worklet';
  world.birdVelocity = Math.min(world.birdVelocity + PHYSICS.gravity * dt, PHYSICS.maxFallSpeed);
  world.birdY += world.birdVelocity * dt;
  if (world.birdY < BIRD.hitRadius) {
    world.birdY = BIRD.hitRadius;
    world.birdVelocity = 0;
  }
}

function handleTap(world: World): void {
  'worklet';
  if (world.phase === 'gameOver') {
    if (world.phaseTime < RESTART_DELAY_SECONDS) return;
    if (world.restartHeld) {
      world.events.push({ type: 'restartRequested' });
      return;
    }
    if (applyAction(world, 'restart')) {
      resetRun(world);
    }
    return;
  }
  if (world.phase === 'dying') return;
  applyAction(world, 'flap');
  world.birdVelocity = PHYSICS.flapVelocity;
}

function isOnGround(world: World): boolean {
  'worklet';
  return world.birdY + BIRD.hitRadius >= WORLD.groundY;
}

function restOnGround(world: World): void {
  'worklet';
  world.birdY = WORLD.groundY - BIRD.hitRadius;
  world.birdVelocity = 0;
}

function stepPlaying(world: World, dt: number): void {
  'worklet';
  applyGravity(world, dt);
  updateObstacles(world, dt);

  let crashed = false;
  for (let i = 0; i < world.obstacles.length; i++) {
    const obstacle = world.obstacles[i];
    if (!obstacle.active) continue;
    if (birdHitsObstacle(world.birdY, obstacle)) {
      crashed = true;
    } else if (!obstacle.passed && obstacle.x + OBSTACLES.width < BIRD.x) {
      obstacle.passed = true;
      world.score += 1;
      world.events.push({ type: 'score', score: world.score });
    }
  }

  if (isOnGround(world)) {
    restOnGround(world);
    crashed = true;
  }

  if (crashed) {
    world.birdVelocity = Math.max(world.birdVelocity, 0);
    applyAction(world, 'crash');
  }
}

function stepDying(world: World, dt: number): void {
  'worklet';
  if (!isOnGround(world)) applyGravity(world, dt);
  if (isOnGround(world)) {
    restOnGround(world);
    applyAction(world, 'land');
  }
}

/** Advances the world by exactly one fixed step. */
export function stepWorld(world: World): void {
  'worklet';
  const dt = PHYSICS.stepSeconds;

  world.prevBirdY = world.birdY;
  for (let i = 0; i < world.obstacles.length; i++) {
    world.obstacles[i].prevX = world.obstacles[i].x;
  }
  world.phaseTime += dt;

  if (world.flapQueued) {
    world.flapQueued = false;
    handleTap(world);
    // A restart moves the bird; do not interpolate across the jump.
    if (world.phase === 'ready') world.prevBirdY = world.birdY;
  }

  if (world.phase === 'playing') stepPlaying(world, dt);
  else if (world.phase === 'dying') stepDying(world, dt);
}
