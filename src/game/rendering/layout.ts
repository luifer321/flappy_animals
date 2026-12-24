import { WORLD } from '../config';

/** Fits the whole playfield on screen and centres it. */
export function fitWorld(width: number, height: number) {
  const scale = Math.min(width / WORLD.width, height / WORLD.height);
  return {
    scale,
    offsetX: (width - WORLD.width * scale) / 2,
    offsetY: (height - WORLD.height * scale) / 2,
  };
}
