import { stepWorld } from '../step';
import type { World } from '../types';
import { createWorld, queueFlap } from '../world';

export function runSteps(world: World, steps: number): void {
  for (let i = 0; i < steps; i++) stepWorld(world);
}

export function startedWorld(seed = 1): World {
  const world = createWorld(seed);
  queueFlap(world);
  stepWorld(world);
  return world;
}
