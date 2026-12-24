import type { SkRSXform } from '@shopify/react-native-skia';

import { FAR_LAYER, LAYER_COPIES, NEAR_LAYER } from './meadow';

function writeLayer(
  transforms: SkRSXform[],
  layer: { scale: number; width: number; y: number; speed: number },
  distance: number
): void {
  'worklet';
  const shift = (distance * layer.speed) % layer.width;
  for (let i = 0; i < LAYER_COPIES; i++) {
    transforms[i].set(layer.scale, 0, i * layer.width - shift, layer.y);
  }
}

/** Places the repeating hills for the distance travelled, in world units. */
export function writeBackground(far: SkRSXform[], near: SkRSXform[], distance: number): void {
  'worklet';
  writeLayer(far, FAR_LAYER, distance);
  writeLayer(near, NEAR_LAYER, distance);
}
