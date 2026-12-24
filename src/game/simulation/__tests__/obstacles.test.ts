import { OBSTACLES, PHYSICS, WORLD } from '../../config';
import { updateObstacles } from '../obstacles';
import { createWorld } from '../world';

test('the pool keeps its size, spacing and reachable gaps over a long run', () => {
  const world = createWorld(7);
  let spawned = 0;
  for (let i = 0; i < 120 * 300; i++) {
    const before = world.rngState;
    updateObstacles(world, PHYSICS.stepSeconds);
    if (world.rngState === before) continue;

    spawned += 1;
    const active = world.obstacles.filter((o) => o.active).sort((a, b) => a.x - b.x);
    const newest = active[active.length - 1];
    expect(newest.x).toBeGreaterThan(WORLD.width);
    expect(newest.gapTop).toBeGreaterThanOrEqual(OBSTACLES.minColumn);
    expect(newest.gapTop + OBSTACLES.gapHeight).toBeLessThanOrEqual(
      WORLD.groundY - OBSTACLES.minColumn
    );
    for (let n = 1; n < active.length; n++) {
      expect(active[n].x - active[n - 1].x).toBeCloseTo(OBSTACLES.spacing, 6);
    }
  }
  expect(world.obstacles).toHaveLength(OBSTACLES.poolSize);
  // Far more columns than slots, so slots are being reused.
  expect(spawned).toBeGreaterThan(100);
});
