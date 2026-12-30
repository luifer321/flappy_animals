import { runSteps, startedWorld } from '../simulation/__tests__/helpers';
import type { World } from '../simulation/types';
import { queueFlap } from '../simulation/world';
import { useGameOverAds } from '../use-game-over-ads';

const mockAds = { recordCompletedGame: jest.fn(async () => {}), maybeShowInterstitial: jest.fn() };

jest.mock('@/ads', () => ({ getAdMobService: () => mockAds }));
jest.mock('react-native', () => ({ AppState: { currentState: 'active' } }));
jest.mock('react-native-worklets', () => ({ scheduleOnUI: (run: () => void) => run() }));
jest.mock('react', () => ({
  useEffect: (run: () => void) => run(),
  useRef: <T>(current: T) => ({ current }),
}));

function GameOver() {
  const world: World = startedWorld();
  const onAdBreak = jest.fn();
  const handle = useGameOverAds({
    world: { get: () => world } as Parameters<typeof useGameOverAds>[0]['world'],
    enabled: true,
    onAdBreak,
  });
  runSteps(world, 900);
  expect(world.phase).toBe('gameOver');
  return { world, onAdBreak, handle };
}

function tap(world: World) {
  queueFlap(world);
  runSteps(world, 1);
}

const settle = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

test('taps cannot restart until the ad closes, then restart normally', async () => {
  let close = () => {};
  mockAds.maybeShowInterstitial.mockReturnValue(new Promise<void>((resolve) => (close = resolve)));
  const { world, onAdBreak, handle } = GameOver();
  handle({ type: 'phase', phase: 'gameOver' });
  await settle();
  tap(world);
  expect(world.phase).toBe('gameOver');

  close();
  await settle();
  expect(onAdBreak).toHaveBeenLastCalledWith(false);
  tap(world);
  expect(world.phase).toBe('ready');

  handle({ type: 'phase', phase: 'ready' });
  expect(world.restartHeld).toBe(true);
});

test('a failing ad service still lets the player restart', async () => {
  mockAds.maybeShowInterstitial.mockRejectedValue(new Error('ads broke'));
  const { world, handle } = GameOver();
  handle({ type: 'phase', phase: 'gameOver' });
  await settle();
  tap(world);
  expect(world.phase).toBe('ready');
});
