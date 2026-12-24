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
  gapHeight: 165,
  spacing: 210,
  scrollSpeed: 130,
  /** Smallest visible length of the top and bottom columns. */
  minColumn: 50,
  firstX: 460,
  hitInset: 2,
  /** Long enough to run past the screen edge on every supported device. */
  spriteHeight: 640,
} as const;

/** Stops the tap that ended a run from also restarting it. */
export const RESTART_DELAY_SECONDS = 0.4;
