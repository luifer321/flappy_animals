/**
 * Plays the real game with imperfect taps. It aims using the validator's safe
 * states, so within the proven timing window it must never crash.
 */
import { BIRD, OBSTACLES, PHYSICS, STAGES } from '../../config';
import { stageIndexFor } from '../../simulation/difficulty';
import { nextRandom } from '../../simulation/random';
import { stepWorld } from '../../simulation/step';
import type { World } from '../../simulation/types';
import { createWorld, queueFlap, setStartColumn } from '../../simulation/world';
import {
  FAIRNESS,
  isSafe,
  jumpArc,
  legalHeights,
  legDistances,
  openingLeg,
  solveLeg,
  type SafeSet,
} from '../reachability';

const ARC = jumpArc(600);
const EARLIEST = Math.ceil(FAIRNESS.minTapSeconds / PHYSICS.stepSeconds);

/**
 * `window` aims anywhere the proof allows and lands at either end of the timing
 * window. A number aims at the best moment and misses by up to that many steps.
 */
export type Error = 'window' | number;

type Run = { from: number; to: number };

function play(sets: SafeSet[], start: number, columns: number, seed: number, error: Error) {
  const world = createWorld(seed);
  setStartColumn(world, start);
  const bot = { rngState: seed * 31 + 7 };
  const random = (count: number) => Math.floor(nextRandom(bot) * count);
  const setFor = (column: number) => sets[Math.min(column, sets.length - 1)];

  const stage = STAGES[stageIndexFor(start)];
  const opening = openingLeg(stage);
  const openingDistances = legDistances(opening);
  const centres = new Map<number, number>([[start - 1, BIRD.startY]]);
  const solved = new Map<number, SafeSet>();
  let missed = 0;

  /** The leg the bird is on, and how far along it. */
  const locate = () => {
    let column = world.nextColumn;
    let ahead = Infinity;
    for (const o of world.obstacles) {
      const distance = o.x + OBSTACLES.width / 2 - BIRD.x;
      if (!o.active) continue;
      centres.set(o.column, o.gapTop + o.gapHeight / 2);
      if (distance > 0 && distance < ahead) {
        ahead = distance;
        column = o.column;
      }
    }
    const current = column - 1;
    const isOpening = current < start;
    const distances = isOpening ? openingDistances : setFor(current).distances;
    const length = isOpening ? opening.length : setFor(current).leg.length;
    const along = ahead === Infinity ? 0 : length - ahead;
    let step = 0;
    while (step + 1 < distances.length && distances[step + 1] <= along + 1e-6) step++;
    return { current, step };
  };

  /** How many steps after a tap at (step, y) the bot taps again. */
  const plan = (current: number, step: number, birdY: number): number => {
    const leg = current < start ? opening : setFor(current).leg;
    const next = setFor(current + 1);
    const centre = centres.get(current)!;
    const change = centres.get(current + 1)! - centre;
    let here = solved.get(current);
    if (!here) {
      here = solveLeg(leg, change, next);
      solved.set(current, here);
    }

    const { min, max, distances } = legalHeights(leg, change, next);
    const steps = distances.length;
    const y = birdY - centre;
    const runs: Run[] = [];
    let legalUntil = 0;
    for (let k = 1; step + k < min.length; k++) {
      const at = step + k;
      const height = y + ARC[k];
      if (height < min[at] || height > max[at]) break;
      legalUntil = k;
      if (k < EARLIEST) continue;
      const ok =
        at < steps
          ? isSafe(here.safe, at, height)
          : isSafe(next.safe, at - steps, height - change);
      if (!ok) continue;
      const last = runs[runs.length - 1];
      if (last && last.to === k - 1) last.to = k;
      else runs.push({ from: k, to: k });
    }

    const window = Math.round(leg.windowMs / 1000 / PHYSICS.stepSeconds);
    const wide = runs.filter((run) => run.to - run.from >= window);
    const longest = runs.reduce<Run | null>(
      (best, run) => (!best || run.to - run.from > best.to - best.from ? run : best),
      null
    );
    if (wide.length === 0) missed += 1;
    const fallback = longest
      ? (longest.from + longest.to) >> 1
      : Math.max(EARLIEST, Math.floor(legalUntil * 0.7));

    if (error === 'window') {
      if (wide.length === 0) return fallback;
      const run = wide[random(wide.length)];
      const first = run.from + random(run.to - run.from - window + 1);
      return first + window * random(2);
    }
    return Math.max(1, fallback + random(2 * error + 1) - error);
  };

  queueFlap(world);
  let wait = 0;
  let tapAt = locate();
  let tapY = world.birdY;
  while (world.score < columns) {
    const tapping = world.flapQueued;
    stepWorld(world);
    if (world.phase !== 'playing') return { world, missed, crashed: true };
    if (tapping) {
      locate();
      wait = plan(tapAt.current, tapAt.step, tapY) - 1;
    } else {
      wait -= 1;
    }
    if (wait <= 0) {
      tapAt = locate();
      tapY = world.birdY;
      queueFlap(world);
    }
  }
  return { world, missed, crashed: false };
}

/** Plays `runs` runs of up to `columns` columns from a stage's first column. */
export function measure(
  sets: SafeSet[],
  start: number,
  columns: number,
  runs: number,
  error: Error
) {
  let crashes = 0;
  let passed = 0;
  let missed = 0;
  for (let seed = 1; seed <= runs; seed++) {
    const result = play(sets, start, columns, seed, error);
    const world: World = result.world;
    passed += world.score;
    missed += result.missed;
    if (result.crashed) crashes += 1;
  }
  return { crashes, passed, missed, crashesPer100: (100 * crashes) / Math.max(1, passed) };
}
