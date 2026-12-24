import { PHYSICS } from '../config';
import type { Phase } from '../simulation/types';

/** Indices into every animal's sprites. */
export const POSE = { ready: 0, leap: 1, drop: 2, rest: 3 } as const;

export type Pose = {
  sprite: number;
  /** Radians. Negative raises the nose. */
  angle: number;
  scaleX: number;
  scaleY: number;
  /** World units added to the drawn position. Collisions ignore it. */
  offsetY: number;
};

const NOSE_UP = (-10 * Math.PI) / 180;
const NOSE_DOWN = (12 * Math.PI) / 180;
/** Falling faster than this switches to the drop pose. */
const DROP_VELOCITY = 80;
const STRETCH = 0.1;
const STRETCH_SECONDS = 0.12;
const SQUASH = 0.15;
const SQUASH_SECONDS = 0.15;

/**
 * How any animal is drawn at this moment. Only the artwork differs between
 * animals; the movement is the same for all of them.
 */
export function poseFor(phase: Phase, phaseTime: number, velocity: number): Pose {
  'worklet';
  const pose: Pose = { sprite: POSE.ready, angle: 0, scaleX: 1, scaleY: 1, offsetY: 0 };

  if (phase === 'ready') {
    pose.offsetY = Math.sin(phaseTime * 5) * 3;
    return pose;
  }

  if (phase === 'gameOver') {
    pose.sprite = POSE.rest;
    const squash = SQUASH * Math.max(0, 1 - phaseTime / SQUASH_SECONDS);
    pose.scaleX = 1 + squash;
    pose.scaleY = 1 - squash;
    // Keeps the feet on the ground while squashed.
    pose.offsetY = squash * 13;
    return pose;
  }

  pose.sprite = velocity > DROP_VELOCITY ? POSE.drop : POSE.leap;
  pose.angle =
    velocity < 0
      ? NOSE_UP * (velocity / PHYSICS.flapVelocity)
      : NOSE_DOWN * (velocity / PHYSICS.maxFallSpeed);

  // A tap sets the velocity, so the time since the last one can be read back.
  const sinceTap = (velocity - PHYSICS.flapVelocity) / PHYSICS.gravity;
  if (phase !== 'dying' && velocity < 0 && sinceTap < STRETCH_SECONDS) {
    const stretch = STRETCH * (1 - sinceTap / STRETCH_SECONDS);
    pose.scaleX = 1 + stretch;
    pose.scaleY = 1 - stretch * 0.7;
  }
  return pose;
}
