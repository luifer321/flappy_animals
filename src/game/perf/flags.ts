/** Turns on the performance panel. Set EXPO_PUBLIC_PERF=1 when bundling. */
export const PERF_BUILD = process.env.EXPO_PUBLIC_PERF === '1';

/** Performance builds use one seed so that every run has the same obstacles. */
export const PERF_SEED = 20261223;

export const STRESS_SPRITE_COUNT = 150;

/**
 * Shows the button that starts runs at a later difficulty stage. It is on in
 * development; set EXPO_PUBLIC_STAGE_PICKER=1 to have it in a release build.
 */
export const STAGE_PICKER = __DEV__ || process.env.EXPO_PUBLIC_STAGE_PICKER === '1';
