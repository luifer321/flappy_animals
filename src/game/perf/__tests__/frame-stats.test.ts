import {
  createFrameStats,
  recordFrame,
  resetFrameStats,
  summarizeFrames,
  WARMUP_MS,
} from '../frame-stats';

const warmUp = () => {
  const stats = createFrameStats();
  recordFrame(stats, WARMUP_MS, 9);
  return stats;
};

test('frames during the warm-up are ignored', () => {
  expect(summarizeFrames(warmUp()).frames).toBe(0);
});

test('steady frames report the refresh rate with nothing late', () => {
  const stats = warmUp();
  for (let i = 0; i < 1000; i++) recordFrame(stats, 16.67, 0.5);
  const summary = summarizeFrames(stats);
  expect(summary.fps).toBeCloseTo(60, 0);
  expect(summary.lateRatio).toBe(0);
  expect(summary.framesOver50).toBe(0);
  expect(summary.p99WorkMs).toBeCloseTo(0.52, 2);
});

test('dropped frames are counted against the median interval', () => {
  const stats = warmUp();
  for (let i = 0; i < 98; i++) recordFrame(stats, 8.33, 0.2);
  recordFrame(stats, 16.67, 0.2);
  recordFrame(stats, 60, 0.2);
  const summary = summarizeFrames(stats);
  expect(summary.lateRatio).toBeCloseTo(0.02);
  expect(summary.framesOver50).toBe(1);
  expect(summary.maxIntervalMs).toBe(60);
});

test('reset clears every counter', () => {
  const stats = warmUp();
  recordFrame(stats, 60, 3);
  resetFrameStats(stats);
  expect(stats).toEqual(createFrameStats());
});
