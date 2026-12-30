// Every distance is in world units. The playfield is fixed so that all screen
// sizes get the same game; rendering scales it to fit the device.
export const WORLD = {
  width: 360,
  height: 640,
  groundY: 570,
} as const;

export const PHYSICS = {
  stepSeconds: 1 / 120,
  /** A longer frame slows the game down instead of skipping through obstacles. */
  maxFrameSeconds: 0.05,
  gravity: 1400,
  flapVelocity: -420,
  maxFallSpeed: 600,
} as const;

export const BIRD = {
  x: 96,
  startY: 290,
  radius: 16,
  /** Slightly smaller than what is drawn. */
  hitRadius: 13,
} as const;

export const OBSTACLES = {
  poolSize: 5,
  width: 60,
  /** Smallest visible length of the top and bottom columns. */
  minColumn: 50,
  firstX: 460,
  hitInset: 2,
  /** Long enough to run past the screen edge on every supported device. */
  spriteHeight: 640,
} as const;

export type Stage = {
  /** Number of the first column in this stage, counting from 0. */
  firstColumn: number;
  speed: number;
  /** Distance from the previous column. */
  spacing: number;
  gapHeight: number;
  /**
   * A tap anywhere inside a window this long must be survivable. The validator
   * rounds it to the nearest physics step.
   */
  windowMs: number;
  /** Largest move of the gap from one column to the next. */
  maxDrop: number;
  maxClimb: number;
  /** Most gaps move at least this share of the distance they could. */
  minMove: number;
};

/**
 * `course.test.ts` proves that every entry, and every change between entries, can
 * be survived with room to spare. Run the tests after editing this or `PHYSICS`.
 */
export const STAGES: readonly Stage[] = [
  { firstColumn: 0, speed: 120, spacing: 230, gapHeight: 175, windowMs: 120, maxDrop: 160, maxClimb: 160, minMove: 0.25 },
  { firstColumn: 5, speed: 130, spacing: 225, gapHeight: 170, windowMs: 110, maxDrop: 180, maxClimb: 180, minMove: 0.3 },
  { firstColumn: 15, speed: 140, spacing: 225, gapHeight: 165, windowMs: 100, maxDrop: 180, maxClimb: 180, minMove: 0.35 },
  { firstColumn: 30, speed: 150, spacing: 225, gapHeight: 160, windowMs: 90, maxDrop: 155, maxClimb: 200, minMove: 0.4 },
  { firstColumn: 50, speed: 160, spacing: 230, gapHeight: 155, windowMs: 80, maxDrop: 130, maxClimb: 210, minMove: 0.45 },
  { firstColumn: 75, speed: 170, spacing: 230, gapHeight: 150, windowMs: 70, maxDrop: 105, maxClimb: 215, minMove: 0.4 },
];

export const DIFFICULTY = {
  /** How fast the scroll speed rises to a new stage's speed, per second. */
  speedRamp: 20,
  /** After the last stage, `minMove` rises to `peakMinMove` by this column. */
  peakColumn: 120,
  peakMinMove: 0.55,
} as const;

/** Stops the tap that ended a run from also restarting it. */
export const RESTART_DELAY_SECONDS = 0.4;
