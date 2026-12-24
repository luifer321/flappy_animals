import type { SkRSXform } from '@shopify/react-native-skia';

import { LAYER_COPIES, type Environment, type LayerPlacement } from './environment';

function writeLayer(transforms: SkRSXform[], layer: LayerPlacement, distance: number): void {
  'worklet';
  const shift = (distance * layer.speed) % layer.width;
  for (let i = 0; i < LAYER_COPIES; i++) {
    transforms[i].set(layer.scale, 0, i * layer.width - shift, layer.y);
  }
}

/** Places the repeating hills for the distance travelled, in world units. */
export function writeBackground(
  far: SkRSXform[],
  near: SkRSXform[],
  placements: Environment['placements'],
  distance: number
): void {
  'worklet';
  writeLayer(far, placements.far, distance);
  writeLayer(near, placements.near, distance);
}
