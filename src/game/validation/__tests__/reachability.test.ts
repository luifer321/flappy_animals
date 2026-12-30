import { PHYSICS } from '../../config';
import { startedWorld, runSteps } from '../../simulation/__tests__/helpers';
import { isEmpty, jumpArc, safeForever, type Leg } from '../reachability';

const leg: Leg = {
  length: 230,
  speedFrom: 130,
  speedTo: 130,
  gapFrom: 165,
  gapTo: 165,
  windowMs: 80,
  maxDrop: 100,
  maxClimb: 100,
};

const count = (values: Uint8Array) => values.reduce((total, value) => total + value, 0);

test('the jump arc matches the game step by step', () => {
  const world = startedWorld();
  // The tap was consumed by the first step, so its height is the arc's entry 1.
  const start = world.birdY - jumpArc(1)[1];
  const arc = jumpArc(120);
  for (let k = 2; k <= 120; k++) {
    runSteps(world, 1);
    if (world.phase !== 'playing') break;
    expect(world.birdY).toBeCloseTo(start + arc[k], 6);
  }
});

test('the jump rises about 63 units and takes 0.6 s to come back', () => {
  const arc = jumpArc(120);
  expect(-Math.min(...arc)).toBeGreaterThan(60);
  expect(-Math.min(...arc)).toBeLessThan(64);
  const back = arc.findIndex((height, k) => k > 0 && height >= 0);
  expect(back * PHYSICS.stepSeconds).toBeCloseTo(0.6, 1);
});

test('a moderate course can be survived forever', () => {
  expect(isEmpty(safeForever(leg))).toBe(false);
});

test('impossible courses are rejected', () => {
  // A gap the jump does not fit through.
  expect(isEmpty(safeForever({ ...leg, gapFrom: 80, gapTo: 80 }))).toBe(true);
  // Far too fast for a long drop.
  const fast = { ...leg, speedFrom: 300, speedTo: 300, maxDrop: 250 };
  expect(isEmpty(safeForever(fast))).toBe(true);
});

test('long drops at speed are rejected once taps must be imprecise', () => {
  const drop = { ...leg, speedFrom: 210, speedTo: 210, length: 210, maxDrop: 180, maxClimb: 0 };
  expect(isEmpty(safeForever({ ...drop, windowMs: 120 }))).toBe(true);
});

test('asking for less precise taps leaves fewer safe states', () => {
  const precise = count(safeForever({ ...leg, windowMs: 40 }).safe);
  const relaxed = count(safeForever({ ...leg, windowMs: 120 }).safe);
  expect(relaxed).toBeLessThan(precise);
});
