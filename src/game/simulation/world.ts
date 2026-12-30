import { BIRD, OBSTACLES } from '../config';
import { resetCourse } from './difficulty';
import { transition } from './phase';
import type { Action, Obstacle, World } from './types';

export function createWorld(seed: number): World {
  const obstacles: Obstacle[] = [];
  for (let i = 0; i < OBSTACLES.poolSize; i++) {
    obstacles.push({
      active: false,
      passed: false,
      x: 0,
      prevX: 0,
      gapTop: 0,
      gapHeight: 0,
      column: 0,
    });
  }

  const world: World = {
    phase: 'ready',
    phaseTime: 0,
    rngState: seed | 0,
    accumulator: 0,
    flapQueued: false,
    birdY: BIRD.startY,
    prevBirdY: BIRD.startY,
    birdVelocity: 0,
    obstacles,
    speed: 0,
    startColumn: 0,
    nextColumn: 0,
    gapCentre: 0,
    score: 0,
    events: [],
    restartHeld: false,
  };
  resetCourse(world);
  return world;
}

/** Sets where runs start. A run in progress is not affected until it restarts. */
export function setStartColumn(world: World, column: number): void {
  'worklet';
  world.startColumn = column;
  if (world.phase === 'ready') resetCourse(world);
}

export function applyAction(world: World, action: Action): boolean {
  'worklet';
  const next = transition(world.phase, action);
  if (next === null) return false;
  world.phase = next;
  world.phaseTime = 0;
  world.events.push({ type: 'phase', phase: next });
  return true;
}

/** Reuses the existing pool. The random state carries on, so each run differs. */
export function resetRun(world: World): void {
  'worklet';
  world.birdY = BIRD.startY;
  world.prevBirdY = BIRD.startY;
  world.birdVelocity = 0;
  for (let i = 0; i < world.obstacles.length; i++) {
    world.obstacles[i].active = false;
    world.obstacles[i].passed = false;
  }
  resetCourse(world);
  world.score = 0;
  world.events.push({ type: 'score', score: 0 });
}

/** Records a tap. The next physics step consumes it. */
export function queueFlap(world: World): void {
  'worklet';
  world.flapQueued = true;
}

/** Holds or releases the Game Over restart tap. */
export function setRestartHeld(world: World, held: boolean): void {
  'worklet';
  world.restartHeld = held;
}

/** Freezes the run and drops pending time and input, so returning never jumps. */
export function pauseWorld(world: World): void {
  'worklet';
  world.accumulator = 0;
  world.flapQueued = false;
  world.prevBirdY = world.birdY;
  for (let i = 0; i < world.obstacles.length; i++) {
    world.obstacles[i].prevX = world.obstacles[i].x;
  }
  applyAction(world, 'pause');
}
