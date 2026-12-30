import { BIRD, DIFFICULTY, OBSTACLES, PHYSICS, STAGES, WORLD } from '../../config';
import { nextGapCentre, stageIndexFor } from '../difficulty';
import { updateObstacles } from '../obstacles';
import type { World } from '../types';
import { createWorld, resetRun, setStartColumn } from '../world';

const last = STAGES[STAGES.length - 1];

/** Scrolls until `columns` have spawned, reporting each one. */
function scroll(world: World, columns: number, onSpawn: (world: World) => void) {
  let spawned = 0;
  while (spawned < columns) {
    const before = world.nextColumn;
    updateObstacles(world, PHYSICS.stepSeconds);
    if (world.nextColumn === before) continue;
    spawned += 1;
    onSpawn(world);
  }
}

test('the pool keeps its size and each column gets its stage gap and spacing', () => {
  const world = createWorld(7);
  const pool = world.obstacles;
  scroll(world, 150, () => {
    const active = world.obstacles.filter((o) => o.active).sort((a, b) => a.x - b.x);
    const newest = active[active.length - 1];
    expect(newest.x).toBeGreaterThan(WORLD.width);
    for (let n = 0; n < active.length; n++) {
      const stage = STAGES[stageIndexFor(active[n].column)];
      expect(active[n].gapHeight).toBe(stage.gapHeight);
      expect(active[n].gapTop).toBeGreaterThanOrEqual(OBSTACLES.minColumn);
      expect(active[n].gapTop + active[n].gapHeight).toBeLessThanOrEqual(
        WORLD.groundY - OBSTACLES.minColumn
      );
      if (n > 0) expect(active[n].x - active[n - 1].x).toBeCloseTo(stage.spacing, 6);
    }
  });
  expect(world.obstacles).toBe(pool);
  expect(pool).toHaveLength(OBSTACLES.poolSize);
});

test('speed only rises, reaches the maximum and stays there', () => {
  const world = createWorld(7);
  expect(world.speed).toBe(STAGES[0].speed);
  let previous = world.speed;
  scroll(world, 150, () => {
    expect(world.speed).toBeGreaterThanOrEqual(previous);
    expect(world.speed).toBeLessThanOrEqual(last.speed);
    previous = world.speed;
  });
  expect(world.speed).toBe(last.speed);
});

test('speed does not change while the last column of a stage can still hit', () => {
  const world = createWorld(7);
  const boundary = STAGES[1].firstColumn;
  scroll(world, boundary + 2, () => {});
  for (let i = 0; i < 2000; i++) {
    const final = world.obstacles.find((o) => o.active && o.column === boundary - 1);
    if (final && final.x + OBSTACLES.width - OBSTACLES.hitInset > BIRD.x - BIRD.hitRadius) {
      expect(world.speed).toBe(STAGES[0].speed);
    }
    updateObstacles(world, PHYSICS.stepSeconds);
  }
  expect(world.speed).toBeGreaterThan(STAGES[0].speed);
});

test('no seed ever moves a gap further than its stage allows', () => {
  const widest = STAGES.map(() => ({ drop: 0, climb: 0 }));
  for (let seed = 0; seed < 2000; seed++) {
    const world = createWorld(seed);
    for (let column = 0; column <= DIFFICULTY.peakColumn + 30; column++) {
      world.nextColumn = column;
      const index = stageIndexFor(column);
      const stage = STAGES[index];
      const centre = nextGapCentre(world);
      const change = centre - world.gapCentre;
      world.gapCentre = centre;

      widest[index].drop = Math.max(widest[index].drop, change);
      widest[index].climb = Math.max(widest[index].climb, -change);
      if (centre < OBSTACLES.minColumn + stage.gapHeight / 2) throw new Error('gap too high');
      if (centre > WORLD.groundY - OBSTACLES.minColumn - stage.gapHeight / 2) {
        throw new Error('gap too low');
      }
      // A new stage starts gently.
      const limit = change > 0 ? stage.maxDrop : stage.maxClimb;
      if (column === stage.firstColumn && Math.abs(change) > 0.3 * limit) {
        throw new Error('a new stage started with a large move');
      }
    }
  }
  STAGES.forEach((stage, i) => {
    expect(widest[i].drop).toBeLessThanOrEqual(stage.maxDrop + 1e-9);
    expect(widest[i].climb).toBeLessThanOrEqual(stage.maxClimb + 1e-9);
    // The limits are also used, so the stages really differ.
    if (i > 1) expect(widest[i].climb).toBeGreaterThan(0.75 * stage.maxClimb);
  });
});

/**
 * How well the next direction can be guessed from the last two moves and the
 * gap's height, and how far gaps move, for the columns of one stage.
 */
function predictability(from: number, to: number) {
  const seen = new Map<string, [number, number]>();
  const size = (move: number) => (move < -60 ? 0 : move < 0 ? 1 : move < 60 ? 2 : 3);
  let moved = 0;
  let columns = 0;
  for (let seed = 0; seed < 3000; seed++) {
    const world = createWorld(seed);
    const centres: number[] = [];
    for (let column = 0; column < to; column++) {
      world.nextColumn = column;
      world.gapCentre = nextGapCentre(world);
      centres.push(world.gapCentre);
    }
    for (let c = Math.max(3, from + 1); c < to; c++) {
      const move = centres[c] - centres[c - 1];
      const key = [
        size(centres[c - 1] - centres[c - 2]),
        size(centres[c - 2] - centres[c - 3]),
        Math.floor(centres[c - 1] / 50),
      ].join();
      const counts = seen.get(key) ?? [0, 0];
      counts[move > 0 ? 1 : 0] += 1;
      seen.set(key, counts);
      moved += Math.abs(move);
      columns += 1;
    }
  }
  let guessed = 0;
  for (const [up, down] of seen.values()) guessed += Math.max(up, down);
  return { guessed: guessed / columns, averageMove: moved / columns };
}

test.each(STAGES)('gaps in the stage at speed $speed cannot be read ahead', (stage) => {
  const index = STAGES.indexOf(stage);
  const to = STAGES[index + 1]?.firstColumn ?? DIFFICULTY.peakColumn;
  const { averageMove } = predictability(stage.firstColumn, to);
  // The generator redraws jumps below this floor, so the average must clear it.
  const floor = stage.minMove * Math.min(stage.maxDrop, stage.maxClimb);
  expect(averageMove).toBeGreaterThan(floor);
});

test.each(STAGES)('gaps in the stage at speed $speed stay less tied to the previous gap', (stage) => {
  const index = STAGES.indexOf(stage);
  const from = stage.firstColumn + 1;
  const to = from + 800;
  let ac = 0;
  const seeds = 12;
  for (let seed = 1; seed <= seeds; seed++) {
    const world = createWorld(seed);
    const centres: number[] = [];
    for (let column = 0; column < to; column++) {
      world.nextColumn = from;
      world.gapCentre = nextGapCentre(world);
      centres.push(world.gapCentre);
    }
    const mean = centres.reduce((sum, y) => sum + y, 0) / centres.length;
    let cov = 0;
    let variance = 0;
    for (let n = 0; n < centres.length; n++) {
      variance += (centres[n] - mean) ** 2;
      if (n > 0) cov += (centres[n] - mean) * (centres[n - 1] - mean);
    }
    ac += cov / variance / seeds;
  }
  // A step from the previous gap scored 0.29 to 0.41. Independent heights score about 0.
  expect(ac).toBeLessThan(0.32);
});

test('restarting puts the course back to the chosen start', () => {
  const world = createWorld(7);
  scroll(world, 40, () => {});
  setStartColumn(world, last.firstColumn);
  resetRun(world);
  expect(world.nextColumn).toBe(last.firstColumn);
  expect(world.speed).toBe(last.speed);
  expect(world.gapCentre).toBe(BIRD.startY);
  setStartColumn(world, 0);
  expect(world.nextColumn).toBe(0);
  expect(world.speed).toBe(STAGES[0].speed);
});
