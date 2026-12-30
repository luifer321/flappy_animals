import { BIRD, OBSTACLES, RESTART_DELAY_SECONDS, PHYSICS, WORLD } from '../../config';
import { transition } from '../phase';
import { stepWorld } from '../step';
import type { Action, Phase } from '../types';
import { createWorld, pauseWorld, queueFlap } from '../world';
import { runSteps, startedWorld } from './helpers';

test('only the listed transitions are allowed', () => {
  const phases: Phase[] = ['ready', 'playing', 'paused', 'dying', 'gameOver'];
  const actions: Action[] = ['flap', 'pause', 'crash', 'land', 'restart'];
  const allowed: string[] = [];
  for (const phase of phases) {
    for (const action of actions) {
      const next = transition(phase, action);
      if (next) allowed.push(`${phase} ${action} ${next}`);
    }
  }
  expect(allowed).toEqual([
    'ready flap playing',
    'playing pause paused',
    'playing crash dying',
    'paused flap playing',
    'dying land gameOver',
    'gameOver restart ready',
  ]);
});

test('passing a column scores once', () => {
  const world = startedWorld();
  const obstacle = world.obstacles.find((o) => o.active)!;
  obstacle.x = BIRD.x - OBSTACLES.width + 0.5;
  obstacle.gapTop = world.birdY - obstacle.gapHeight / 2;
  world.events.length = 0;
  runSteps(world, 4);
  expect(world.score).toBe(1);
  expect(world.events).toEqual([{ type: 'score', score: 1 }]);
});

test('a crash goes through dying before game over', () => {
  const world = startedWorld();
  const obstacle = world.obstacles.find((o) => o.active)!;
  obstacle.x = BIRD.x - OBSTACLES.width / 2;
  obstacle.gapTop = 50;
  world.birdY = 400;
  stepWorld(world);
  expect(world.phase).toBe('dying');
  queueFlap(world);
  runSteps(world, 240);
  expect(world.phase).toBe('gameOver');
  expect(world.birdY).toBe(WORLD.groundY - BIRD.hitRadius);
});

test('a held Game Over tap asks to restart without leaving the Game Over screen', () => {
  const world = startedWorld();
  runSteps(world, 600);
  expect(world.phase).toBe('gameOver');

  world.restartHeld = true;
  world.events.length = 0;
  runSteps(world, Math.ceil(RESTART_DELAY_SECONDS / PHYSICS.stepSeconds));
  queueFlap(world);
  stepWorld(world);
  expect(world.phase).toBe('gameOver');
  expect(world.events).toEqual([{ type: 'restartRequested' }]);
});

test('restarting waits briefly, then resets without creating new objects', () => {
  const world = startedWorld();
  const pool = world.obstacles;
  runSteps(world, 600);
  expect(world.phase).toBe('gameOver');

  world.phaseTime = 0;
  queueFlap(world);
  stepWorld(world);
  expect(world.phase).toBe('gameOver');

  runSteps(world, Math.ceil(RESTART_DELAY_SECONDS / PHYSICS.stepSeconds));
  queueFlap(world);
  stepWorld(world);
  expect(world.phase).toBe('ready');
  expect(world.score).toBe(0);
  expect(world.birdY).toBe(BIRD.startY);
  expect(world.prevBirdY).toBe(BIRD.startY);
  expect(world.obstacles).toBe(pool);
  expect(world.obstacles.every((o) => !o.active)).toBe(true);
});

test('pausing freezes the run and drops pending time and taps', () => {
  const world = startedWorld();
  runSteps(world, 30);
  world.accumulator = 0.004;
  queueFlap(world);
  pauseWorld(world);
  const frozen = JSON.stringify(world.obstacles);
  const y = world.birdY;
  runSteps(world, 600);
  expect(world.phase).toBe('paused');
  expect(world.accumulator).toBe(0);
  expect(world.birdY).toBe(y);
  expect(world.prevBirdY).toBe(y);
  expect(JSON.stringify(world.obstacles)).toBe(frozen);

  queueFlap(world);
  stepWorld(world);
  expect(world.phase).toBe('playing');
});

test('pausing before the run starts changes nothing', () => {
  const world = createWorld(1);
  pauseWorld(world);
  expect(world.phase).toBe('ready');
});
