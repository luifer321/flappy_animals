import { BIRD, OBSTACLES } from '../config';
import type { Obstacle } from './types';

const FAR = 100000;

export function circleHitsRect(
  cx: number,
  cy: number,
  radius: number,
  left: number,
  top: number,
  right: number,
  bottom: number
): boolean {
  'worklet';
  const nearestX = Math.max(left, Math.min(cx, right));
  const nearestY = Math.max(top, Math.min(cy, bottom));
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < radius * radius;
}

export function birdHitsObstacle(birdY: number, obstacle: Obstacle): boolean {
  'worklet';
  const inset = OBSTACLES.hitInset;
  const left = obstacle.x + inset;
  const right = obstacle.x + OBSTACLES.width - inset;
  return (
    circleHitsRect(BIRD.x, birdY, BIRD.hitRadius, left, -FAR, right, obstacle.gapTop - inset) ||
    circleHitsRect(
      BIRD.x,
      birdY,
      BIRD.hitRadius,
      left,
      obstacle.gapTop + OBSTACLES.gapHeight + inset,
      right,
      FAR
    )
  );
}
