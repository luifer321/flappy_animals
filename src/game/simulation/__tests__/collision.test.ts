import { BIRD, OBSTACLES } from '../../config';
import { birdHitsObstacle, circleHitsRect } from '../collision';
import type { Obstacle } from '../types';

const GAP = 165;

const obstacle = (x: number, gapTop = 200): Obstacle => ({
  active: true,
  passed: false,
  x,
  prevX: x,
  gapTop,
  gapHeight: GAP,
  column: 0,
});

const overBird = obstacle(BIRD.x - OBSTACLES.width / 2);

test('touching an edge is not a hit, overlapping it is', () => {
  expect(circleHitsRect(0, 0, 10, 10, -5, 20, 5)).toBe(false);
  expect(circleHitsRect(1, 0, 10, 10, -5, 20, 5)).toBe(true);
});

test('a corner uses the real circle, not its bounding box', () => {
  expect(circleHitsRect(0, 0, 10, 8, 8, 20, 20)).toBe(false);
  expect(circleHitsRect(0, 0, 12, 8, 8, 20, 20)).toBe(true);
});

test('the middle of the gap is safe', () => {
  expect(birdHitsObstacle(200 + GAP / 2, overBird)).toBe(false);
});

test('both columns are solid, including far above the screen', () => {
  expect(birdHitsObstacle(200, overBird)).toBe(true);
  expect(birdHitsObstacle(200 + GAP, overBird)).toBe(true);
  expect(birdHitsObstacle(-500, overBird)).toBe(true);
});

test('a column that is not level with the bird cannot hit it', () => {
  expect(birdHitsObstacle(10, obstacle(BIRD.x + 100))).toBe(false);
});

test('the hitbox is more forgiving than the drawing', () => {
  // The drawn bird overlaps the drawn column by 2 units here.
  const gapTop = 200;
  expect(birdHitsObstacle(gapTop + BIRD.radius - 2, overBird)).toBe(false);
});
