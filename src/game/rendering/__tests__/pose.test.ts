import { PHYSICS } from '../../config';
import { POSE, poseFor } from '../pose';

test('a tap starts a stretched leap with the nose up', () => {
  const pose = poseFor('playing', 0, PHYSICS.flapVelocity);
  expect(pose.sprite).toBe(POSE.leap);
  expect(pose.angle).toBeLessThan(0);
  expect(pose.scaleX).toBeGreaterThan(1);
  expect(pose.scaleY).toBeLessThan(1);
});

test('falling shows the drop pose with the nose down', () => {
  const pose = poseFor('playing', 1, PHYSICS.maxFallSpeed);
  expect(pose.sprite).toBe(POSE.drop);
  expect(pose.angle).toBeGreaterThan(0);
  expect(pose.scaleX).toBe(1);
});

test('landing squashes briefly and then rests', () => {
  expect(poseFor('gameOver', 0, 0).sprite).toBe(POSE.rest);
  expect(poseFor('gameOver', 0, 0).scaleY).toBeLessThan(1);
  expect(poseFor('gameOver', 1, 0).scaleY).toBe(1);
});

test('waiting to start uses the standing pose without tilting', () => {
  const pose = poseFor('ready', 0.3, 0);
  expect(pose.sprite).toBe(POSE.ready);
  expect(pose.angle).toBe(0);
});
