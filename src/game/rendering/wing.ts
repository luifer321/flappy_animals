import { PHYSICS } from '../config';
import type { Phase } from '../simulation/types';

const RAISED = (35 * Math.PI) / 180;
const LOWERED = (-30 * Math.PI) / 180;
const DOWNSTROKE_SECONDS = 0.09;
const STROKE_SECONDS = 0.22;

/**
 * Wing rotation in radians, positive when raised. A tap sets the bird's velocity,
 * so the time since the last tap can be read back from it without extra state.
 */
export function wingAngle(phase: Phase, phaseTime: number, velocity: number): number {
  'worklet';
  if (phase === 'ready') return Math.sin(phaseTime * 8) * 0.25;
  const sinceFlap = (velocity - PHYSICS.flapVelocity) / PHYSICS.gravity;
  // A velocity of zero also means resting on the ground or against the top edge.
  if (velocity >= 0 || sinceFlap >= STROKE_SECONDS) return 0;
  if (sinceFlap < DOWNSTROKE_SECONDS) {
    return RAISED + ((LOWERED - RAISED) * sinceFlap) / DOWNSTROKE_SECONDS;
  }
  return LOWERED * (1 - (sinceFlap - DOWNSTROKE_SECONDS) / (STROKE_SECONDS - DOWNSTROKE_SECONDS));
}
