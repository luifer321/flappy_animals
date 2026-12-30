export type Phase = 'ready' | 'playing' | 'paused' | 'dying' | 'gameOver';

export type Action = 'flap' | 'pause' | 'crash' | 'land' | 'restart';

export type Obstacle = {
  active: boolean;
  passed: boolean;
  x: number;
  prevX: number;
  /** Bottom edge of the top column. */
  gapTop: number;
  gapHeight: number;
  /** Number of the column in the course, counting from 0. */
  column: number;
};

export type GameEvent =
  | { type: 'phase'; phase: Phase }
  | { type: 'score'; score: number }
  | { type: 'restartRequested' };

/** Mutated in place on the UI thread. Nothing here is replaced during a frame. */
export type World = {
  phase: Phase;
  /** Seconds spent in the current phase. */
  phaseTime: number;
  rngState: number;
  accumulator: number;
  flapQueued: boolean;
  birdY: number;
  prevBirdY: number;
  birdVelocity: number;
  obstacles: Obstacle[];
  /** Current scroll speed. */
  speed: number;
  /** Column a run starts at. Only the development option changes it from 0. */
  startColumn: number;
  nextColumn: number;
  /** Gap centre of the newest column. */
  gapCentre: number;
  score: number;
  events: GameEvent[];
  /**
   * When true, a Game Over tap asks React to restart instead of restarting here.
   * Ads stay outside the simulation; this flag only holds the transition.
   */
  restartHeld: boolean;
};
