import { BIRD, PHYSICS, WORLD } from '../../config';
import { advanceWorld, interpolationAlpha } from '../advance';
import { stepWorld } from '../step';
import { createWorld, queueFlap } from '../world';
import { runSteps, startedWorld } from './helpers';

test('the bird holds still until the first tap', () => {
  const world = createWorld(1);
  runSteps(world, 240);
  expect(world.birdY).toBe(BIRD.startY);
  expect(world.phase).toBe('ready');
});

test('a tap is consumed by the next step and sends the bird up', () => {
  const world = createWorld(1);
  queueFlap(world);
  expect(world.birdY).toBe(BIRD.startY);
  stepWorld(world);
  expect(world.flapQueued).toBe(false);
  expect(world.birdY).toBeLessThan(BIRD.startY);
});

test('gravity accelerates the fall up to the maximum speed', () => {
  const world = startedWorld();
  world.birdY = 20;
  world.birdVelocity = 0;
  stepWorld(world);
  expect(world.birdVelocity).toBeCloseTo(PHYSICS.gravity * PHYSICS.stepSeconds);
  runSteps(world, 60);
  expect(world.birdVelocity).toBe(PHYSICS.maxFallSpeed);
});

test('the ceiling stops the bird without ending the run', () => {
  const world = startedWorld();
  world.birdY = BIRD.hitRadius + 1;
  queueFlap(world);
  stepWorld(world);
  expect(world.birdY).toBe(BIRD.hitRadius);
  expect(world.phase).toBe('playing');
});

test('hitting the ground ends the run', () => {
  const world = startedWorld();
  runSteps(world, 600);
  expect(world.birdY).toBe(WORLD.groundY - BIRD.hitRadius);
  expect(world.phase).toBe('gameOver');
});

test('a long frame is clamped so nothing is skipped', () => {
  const world = startedWorld();
  const clamped = startedWorld();
  advanceWorld(world, 2);
  advanceWorld(clamped, PHYSICS.maxFrameSeconds);
  expect(world).toEqual(clamped);
});

test('leftover time becomes the interpolation factor', () => {
  const world = startedWorld();
  advanceWorld(world, PHYSICS.stepSeconds * 1.5);
  expect(interpolationAlpha(world)).toBeCloseTo(0.5);
});
