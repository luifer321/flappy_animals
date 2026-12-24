// Fixed histograms, so recording a frame never allocates.
const INTERVAL_BUCKET_MS = 0.25;
const INTERVAL_BUCKETS = 401; // up to 100 ms
const WORK_BUCKET_MS = 0.02;
const WORK_BUCKETS = 501; // up to 10 ms
/** The plan excludes the first seconds after a reset. */
export const WARMUP_MS = 5000;

export type FrameStats = {
  elapsedMs: number;
  frames: number;
  recordedMs: number;
  framesOver50: number;
  maxIntervalMs: number;
  maxWorkMs: number;
  intervals: number[];
  work: number[];
};

export type FrameSummary = {
  frames: number;
  seconds: number;
  fps: number;
  medianIntervalMs: number;
  p99IntervalMs: number;
  /** Share of frames longer than 1.5 times the median interval. */
  lateRatio: number;
  framesOver50: number;
  maxIntervalMs: number;
  p99WorkMs: number;
  maxWorkMs: number;
};

export function createFrameStats(): FrameStats {
  return {
    elapsedMs: 0,
    frames: 0,
    recordedMs: 0,
    framesOver50: 0,
    maxIntervalMs: 0,
    maxWorkMs: 0,
    intervals: new Array<number>(INTERVAL_BUCKETS).fill(0),
    work: new Array<number>(WORK_BUCKETS).fill(0),
  };
}

export function resetFrameStats(stats: FrameStats): void {
  'worklet';
  stats.elapsedMs = 0;
  stats.frames = 0;
  stats.recordedMs = 0;
  stats.framesOver50 = 0;
  stats.maxIntervalMs = 0;
  stats.maxWorkMs = 0;
  stats.intervals.fill(0);
  stats.work.fill(0);
}

export function recordFrame(stats: FrameStats, intervalMs: number, workMs: number): void {
  'worklet';
  stats.elapsedMs += intervalMs;
  if (stats.elapsedMs <= WARMUP_MS) return;

  stats.frames += 1;
  stats.recordedMs += intervalMs;
  if (intervalMs > 50) stats.framesOver50 += 1;
  stats.maxIntervalMs = Math.max(stats.maxIntervalMs, intervalMs);
  stats.maxWorkMs = Math.max(stats.maxWorkMs, workMs);
  stats.intervals[Math.min(INTERVAL_BUCKETS - 1, Math.floor(intervalMs / INTERVAL_BUCKET_MS))] += 1;
  stats.work[Math.min(WORK_BUCKETS - 1, Math.floor(workMs / WORK_BUCKET_MS))] += 1;
}

/** Upper edge of the bucket that holds the requested share of samples. */
function percentile(histogram: number[], total: number, share: number, bucketMs: number): number {
  'worklet';
  const target = Math.ceil(total * share);
  let seen = 0;
  for (let i = 0; i < histogram.length; i++) {
    seen += histogram[i];
    if (seen >= target && seen > 0) return (i + 1) * bucketMs;
  }
  return 0;
}

export function summarizeFrames(stats: FrameStats): FrameSummary {
  'worklet';
  const { frames, recordedMs, intervals } = stats;
  const median = percentile(intervals, frames, 0.5, INTERVAL_BUCKET_MS);
  // The median is a bucket's upper edge; its midpoint is the better estimate.
  const lateFrom = Math.ceil(((median - INTERVAL_BUCKET_MS / 2) * 1.5) / INTERVAL_BUCKET_MS);
  let late = 0;
  for (let i = lateFrom; i < intervals.length; i++) late += intervals[i];

  return {
    frames,
    seconds: recordedMs / 1000,
    fps: recordedMs > 0 ? (frames * 1000) / recordedMs : 0,
    medianIntervalMs: median,
    p99IntervalMs: percentile(intervals, frames, 0.99, INTERVAL_BUCKET_MS),
    lateRatio: frames > 0 ? late / frames : 0,
    framesOver50: stats.framesOver50,
    maxIntervalMs: stats.maxIntervalMs,
    p99WorkMs: percentile(stats.work, frames, 0.99, WORK_BUCKET_MS),
    maxWorkMs: stats.maxWorkMs,
  };
}
