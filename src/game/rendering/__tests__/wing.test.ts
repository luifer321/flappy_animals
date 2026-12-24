import { PHYSICS } from '../../config';
import { wingAngle } from '../wing';

const velocityAfter = (seconds: number) => PHYSICS.flapVelocity + PHYSICS.gravity * seconds;

test('a tap raises the wing, sweeps it down and returns it to rest', () => {
  expect(wingAngle('playing', 0, velocityAfter(0))).toBeGreaterThan(0);
  expect(wingAngle('playing', 0, velocityAfter(0.09))).toBeLessThan(0);
  expect(wingAngle('playing', 0, velocityAfter(0.25))).toBe(0);
});

test('the wing is at rest while falling or on the ground', () => {
  expect(wingAngle('dying', 0, PHYSICS.maxFallSpeed)).toBe(0);
  expect(wingAngle('gameOver', 1, 0)).toBe(0);
});
