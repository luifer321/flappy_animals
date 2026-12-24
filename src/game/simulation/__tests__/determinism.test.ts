import { autopilotShouldFlap } from '../../perf/autopilot';
import { advanceWorld } from '../advance';
import { createWorld, queueFlap } from '../world';

/**
 * Plays 60 seconds at a given refresh rate. Taps are decided 30 times a second,
 * a moment that falls on a frame boundary at 60, 90 and 120 Hz alike.
 */
function play(hz: number) {
  const world = createWorld(42);
  const framesPerDecision = hz / 30;
  let best = 0;
  for (let frame = 0; frame < hz * 60; frame++) {
    if (frame % framesPerDecision === 0 && autopilotShouldFlap(world)) queueFlap(world);
    advanceWorld(world, 1 / hz);
    best = Math.max(best, world.score);
  }
  return { ...world, accumulator: 0, best };
}

test('the same seed and taps give the same run at 60, 90 and 120 Hz', () => {
  const at60 = play(60);
  // The run has to get somewhere for the comparison to mean anything.
  expect(at60.best).toBeGreaterThan(5);
  expect(play(90)).toEqual(at60);
  expect(play(120)).toEqual(at60);
});
