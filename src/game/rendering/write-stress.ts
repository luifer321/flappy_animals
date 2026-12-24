import type { SkRSXform } from '@shopify/react-native-skia';

import { WORLD } from '../config';
import { STRESS_SPRITE_COUNT } from '../perf/flags';
import { TEXTURE_SCALE } from './sprite-sheet';

/** Moves extra sprites around to load the renderer. Purely a function of time. */
export function writeStress(transforms: SkRSXform[], offset: number, seconds: number): void {
  'worklet';
  for (let i = 0; i < STRESS_SPRITE_COUNT; i++) {
    const x = ((i * 47 + seconds * (40 + (i % 7) * 12)) % (WORLD.width + 16)) - 16;
    const y = (i * 83 + seconds * (25 + (i % 5) * 15)) % WORLD.groundY;
    transforms[offset + i].set(1 / TEXTURE_SCALE, 0, x, y);
  }
}
