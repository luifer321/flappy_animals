/**
 * Proves that obstacle sequences can be survived. Only tests import this, so none
 * of it ships in the app.
 *
 * It works backwards. A state is a moment to tap: how far past a column the bird
 * is, and its height. The state is safe if, whatever the next gap turns out to
 * be, there is a whole window of moments for the following tap that all lead to
 * safe states again.
 */
import { BIRD, DIFFICULTY, OBSTACLES, PHYSICS, type Stage } from '../config';

export const FAIRNESS = {
  /** Kept free at every gap edge, on top of the real hitbox. */
  clearance: 6,
  /** Nobody is expected to tap faster than this. */
  minTapSeconds: 0.18,
  /** Spacing of the height changes that are tried. */
  changeStep: 10,
} as const;

const DT = PHYSICS.stepSeconds;
/** Rows of one height unit each, relative to the centre of the current gap. */
const ROWS = 900;
const ROW_OFFSET = 450;

/** A column can touch the bird while their centres are closer than this. */
export const REACH = OBSTACLES.width / 2 - OBSTACLES.hitInset + BIRD.hitRadius;

/** Room between a gap edge and the ceiling or the ground. */
const HEADROOM = OBSTACLES.minColumn - BIRD.hitRadius - FAIRNESS.clearance;

/** Height moved k steps after a tap, exactly as `stepWorld` moves the bird. */
export function jumpArc(steps: number): Float64Array {
  const arc = new Float64Array(steps + 1);
  let velocity: number = PHYSICS.flapVelocity;
  for (let k = 1; k <= steps; k++) {
    velocity = Math.min(velocity + PHYSICS.gravity * DT, PHYSICS.maxFallSpeed);
    arc[k] = arc[k - 1] + velocity * DT;
  }
  return arc;
}

/** One column to the next, centre to centre. */
export type Leg = {
  length: number;
  speedFrom: number;
  speedTo: number;
  /** Null at the start of a run, where there is no column to leave. */
  gapFrom: number | null;
  gapTo: number;
  windowMs: number;
  maxDrop: number;
  maxClimb: number;
};

export type SafeSet = {
  leg: Leg;
  /** Distance travelled from the start of the leg, one entry per step. */
  distances: Float64Array;
  /** Indexed by step and row; 1 where tapping is safe. */
  safe: Uint8Array;
};

/** The speed only starts to rise once the column being left is out of reach. */
export function legDistances(leg: Leg): Float64Array {
  const distances: number[] = [];
  let speed = leg.speedFrom;
  for (let distance = 0; distance < leg.length; ) {
    distances.push(distance);
    if (distance >= REACH) speed = Math.min(leg.speedTo, speed + DIFFICULTY.speedRamp * DT);
    distance += speed * DT;
  }
  return Float64Array.from(distances);
}

export function isSafe(set: Uint8Array, step: number, y: number): boolean {
  const base = step * ROWS + ROW_OFFSET;
  return set[base + Math.floor(y)] === 1 && set[base + Math.ceil(y)] === 1;
}

/** Where the bird may be at each step of this leg and the one after it. */
export function legalHeights(leg: Leg, change: number, next: SafeSet) {
  const distances = legDistances(leg);
  const steps = distances.length;
  const total = steps + next.distances.length;
  const min = new Float64Array(total);
  const max = new Float64Array(total);
  // One step of travel wider than the real reach, to cover rounding.
  const reach = REACH + Math.max(leg.speedTo, next.leg.speedTo) * DT;
  const half = (gap: number) => gap / 2 - (BIRD.hitRadius - OBSTACLES.hitInset) - FAIRNESS.clearance;
  const gapFrom = leg.gapFrom ?? leg.gapTo;

  for (let t = 0; t < total; t++) {
    const along = t < steps ? distances[t] : leg.length + next.distances[t - steps];
    if (leg.gapFrom !== null && along <= reach) {
      min[t] = -half(leg.gapFrom);
      max[t] = half(leg.gapFrom);
    } else if (Math.abs(along - leg.length) <= reach) {
      min[t] = change - half(leg.gapTo);
      max[t] = change + half(leg.gapTo);
    } else if (along >= leg.length + next.leg.length - reach) {
      // The column after next is unknown, so a tap has to come before it.
      min[t] = 1;
      max[t] = 0;
    } else {
      // Between columns the bird stays clear of the ceiling and the ground.
      const above = change - leg.gapTo / 2;
      const below = change + leg.gapTo / 2;
      min[t] = (t < steps ? Math.min(-gapFrom / 2, above) : above) - HEADROOM;
      max[t] = (t < steps ? Math.max(gapFrom / 2, below) : below) + HEADROOM;
    }
  }
  return { distances, min, max };
}

const ARC = jumpArc(600);

/** Safe taps on this leg when the next gap is `change` units lower. */
export function solveLeg(leg: Leg, change: number, next: SafeSet): SafeSet {
  const { distances, min, max } = legalHeights(leg, change, next);
  const steps = distances.length;
  const total = min.length;
  const window = Math.round(leg.windowMs / 1000 / DT);
  const earliest = Math.ceil(FAIRNESS.minTapSeconds / DT);
  const safe = new Uint8Array(steps * ROWS);
  const nextSafe = next.safe;

  // The two rows around each arc height, as offsets from the starting row. This
  // is the hot loop, so it does no rounding of its own.
  const low = ARC.map(Math.floor);
  const high = ARC.map(Math.ceil);
  const nextLow = ARC.map((height) => Math.floor(height - change));
  const nextHigh = ARC.map((height) => Math.ceil(height - change));

  for (let t = steps - 1; t >= 0; t--) {
    const top = max[t];
    for (let y = Math.ceil(min[t]); y <= top; y++) {
      const row = ROW_OFFSET + y;
      let run = 0;
      for (let k = 1, at = t + 1; at < total; k++, at++) {
        const height = y + ARC[k];
        if (height < min[at] || height > max[at]) break;
        if (k < earliest) continue;
        let ok: number;
        if (at < steps) {
          const base = at * ROWS + row;
          ok = safe[base + low[k]] & safe[base + high[k]];
        } else {
          const base = (at - steps) * ROWS + row;
          ok = nextSafe[base + nextLow[k]] & nextSafe[base + nextHigh[k]];
        }
        if (ok === 0) run = 0;
        else if (++run > window) {
          safe[t * ROWS + row] = 1;
          break;
        }
      }
    }
  }
  return { leg, distances, safe };
}

export function heightChanges(leg: Leg): number[] {
  const changes = new Set([0, -leg.maxClimb, leg.maxDrop]);
  for (let change = FAIRNESS.changeStep; change < leg.maxDrop; change += FAIRNESS.changeStep) {
    changes.add(change);
  }
  for (let change = FAIRNESS.changeStep; change < leg.maxClimb; change += FAIRNESS.changeStep) {
    changes.add(-change);
  }
  // The extremes fail first, so an impossible leg is rejected quickly.
  return [...changes].sort((a, b) => Math.abs(b) - Math.abs(a));
}

export function isEmpty(set: SafeSet): boolean {
  return !set.safe.includes(1);
}

export function sameStates(a: SafeSet, b: SafeSet): boolean {
  return a.safe.length === b.safe.length && a.safe.every((value, i) => value === b.safe[i]);
}

/** Safe taps on this leg whatever the next gap is. */
export function safeBefore(leg: Leg, next: SafeSet): SafeSet {
  let result: SafeSet | null = null;
  for (const change of heightChanges(leg)) {
    const solved = solveLeg(leg, change, next);
    if (result === null) result = solved;
    else for (let i = 0; i < result.safe.length; i++) result.safe[i] &= solved.safe[i];
    if (isEmpty(result)) break;
  }
  return result!;
}

/** Safe taps when the same leg repeats forever. Empty if it cannot. */
export function safeForever(leg: Leg): SafeSet {
  const distances = legDistances(leg);
  const gap = leg.gapFrom ?? leg.gapTo;
  const safe = new Uint8Array(distances.length * ROWS);
  // Start by assuming everything is safe and remove what turns out not to be.
  for (let t = 0; t < distances.length; t++) {
    for (let y = -Math.floor(gap / 2 + HEADROOM); y <= gap / 2 + HEADROOM; y++) {
      safe[t * ROWS + ROW_OFFSET + y] = 1;
    }
  }

  let set: SafeSet = { leg, distances, safe };
  for (;;) {
    const next = safeBefore(leg, set);
    if (isEmpty(next) || sameStates(next, set)) return next;
    set = next;
  }
}

function stageAt(stages: readonly Stage[], column: number): Stage {
  return stages.findLast((stage) => column >= stage.firstColumn) ?? stages[0];
}

/** The leg from `column` to the one after it. `scale` widens the height limits. */
export function legAfter(stages: readonly Stage[], column: number, scale = 1): Leg {
  const from = stageAt(stages, column);
  const to = stageAt(stages, column + 1);
  return {
    length: to.spacing,
    speedFrom: from.speed,
    speedTo: to.speed,
    gapFrom: from.gapHeight,
    gapTo: to.gapHeight,
    windowMs: to.windowMs,
    maxDrop: to.maxDrop * scale,
    maxClimb: to.maxClimb * scale,
  };
}

/** A column of one stage followed by another of the same stage. */
export function steadyLeg(stage: Stage, scale = 1): Leg {
  return legAfter([{ ...stage, firstColumn: 0 }], 0, scale);
}

/** From the first tap of a run to its first column. */
export function openingLeg(stage: Stage, scale = 1): Leg {
  return {
    length: OBSTACLES.firstX + OBSTACLES.width / 2 - BIRD.x,
    speedFrom: stage.speed,
    speedTo: stage.speed,
    gapFrom: null,
    gapTo: stage.gapHeight,
    windowMs: stage.windowMs,
    maxDrop: stage.maxDrop * scale,
    maxClimb: stage.maxClimb * scale,
  };
}

/**
 * Safe taps after each column, for a run through every stage. The entry for the
 * last stage's first column holds for all columns after it. An empty entry means
 * the table is unfair from that column.
 */
export function proveCourse(stages: readonly Stage[], scale = 1): SafeSet[] {
  const last = stages[stages.length - 1].firstColumn;
  const sets: SafeSet[] = [];
  sets[last] = safeForever(legAfter(stages, last, scale));
  for (let column = last - 1; column >= 0; column--) {
    const leg = legAfter(stages, column, scale);
    const next = sets[column + 1];
    // Once a stage's sets stop changing, the earlier columns share them.
    const settled =
      JSON.stringify(leg) === JSON.stringify(next.leg) &&
      sameStates(next, sets[column + 2] ?? next);
    sets[column] = settled ? next : safeBefore(leg, next);
  }
  return sets;
}

/** Whether a run that starts at `column` is safe whatever its first gap is. */
export function openingIsSafe(
  stages: readonly Stage[],
  column: number,
  sets: SafeSet[],
  scale = 1
): boolean {
  const leg = openingLeg(stageAt(stages, column), scale);
  const next = sets[Math.min(column, sets.length - 1)];
  return heightChanges(leg).every((change) => isSafe(solveLeg(leg, change, next).safe, 0, 0));
}
