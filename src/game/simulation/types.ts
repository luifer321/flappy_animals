export type Phase = 'ready' | 'playing' | 'paused' | 'dying' | 'gameOver';

export type Action = 'flap' | 'pause' | 'crash' | 'land' | 'restart';

export type Obstacle = {
  active: boolean;
  passed: boolean;
  x: number;
  prevX: number;
  /** Bottom edge of the top column. */
  gapTop: number;
};

export type GameEvent = { type: 'phase'; phase: Phase } | { type: 'score'; score: number };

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
  score: number;
  events: GameEvent[];
};
