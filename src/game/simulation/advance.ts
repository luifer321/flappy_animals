import { PHYSICS } from '../config';
import { stepWorld } from './step';
import type { World } from './types';

/** Absorbs floating point error so 60, 90 and 120 Hz run the same step count. */
const EPSILON = 1e-9;

/** Runs as many fixed steps as the frame's elapsed time covers. */
export function advanceWorld(world: World, frameSeconds: number): void {
  'worklet';
  world.accumulator += Math.min(frameSeconds, PHYSICS.maxFrameSeconds);
  while (world.accumulator >= PHYSICS.stepSeconds - EPSILON) {
    stepWorld(world);
    world.accumulator -= PHYSICS.stepSeconds;
  }
}

/** How far rendering sits between the previous and the current step, 0 to 1. */
export function interpolationAlpha(world: World): number {
  'worklet';
  return Math.max(0, Math.min(1, world.accumulator / PHYSICS.stepSeconds));
}
