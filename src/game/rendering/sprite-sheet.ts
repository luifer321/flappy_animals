import { Skia, type SkImage, type SkRect } from '@shopify/react-native-skia';

import { BIRD, OBSTACLES } from '../config';

/** Texture pixels per world unit. */
export const TEXTURE_SCALE = 2;

export type SpriteSheet = {
  image: SkImage;
  columnTop: SkRect;
  columnBottom: SkRect;
  bird: SkRect;
  stressDot: SkRect;
};

const CAP_HEIGHT = 24;

/**
 * Draws the placeholder shapes into one texture, so that the game already uses
 * the same atlas path that the final art will.
 */
export function createSpriteSheet(): SpriteSheet {
  const columnWidth = OBSTACLES.width * TEXTURE_SCALE;
  const columnHeight = OBSTACLES.spriteHeight * TEXTURE_SCALE;
  const birdSize = BIRD.radius * 2 * TEXTURE_SCALE;

  const columnTop = Skia.XYWHRect(4, 4, columnWidth, columnHeight);
  const columnBottom = Skia.XYWHRect(132, 4, columnWidth, columnHeight);
  const bird = Skia.XYWHRect(260, 4, birdSize, birdSize);
  const stressDot = Skia.XYWHRect(260, 80, 32, 32);

  const surface = Skia.Surface.Make(328, columnHeight + 8);
  if (!surface) throw new Error('Could not create the sprite sheet surface');
  const canvas = surface.getCanvas();
  const paint = Skia.Paint();
  paint.setAntiAlias(true);

  const fill = (color: string) => {
    paint.setColor(Skia.Color(color));
    return paint;
  };

  canvas.drawRect(columnTop, fill('#2a9d8f'));
  canvas.drawRect(columnBottom, fill('#2a9d8f'));
  const capHeight = CAP_HEIGHT * TEXTURE_SCALE;
  canvas.drawRect(
    Skia.XYWHRect(columnTop.x, columnTop.y + columnHeight - capHeight, columnWidth, capHeight),
    fill('#1f776d')
  );
  canvas.drawRect(
    Skia.XYWHRect(columnBottom.x, columnBottom.y, columnWidth, capHeight),
    fill('#1f776d')
  );

  const centre = birdSize / 2;
  canvas.drawCircle(bird.x + centre, bird.y + centre, centre, fill('#e76f51'));
  canvas.drawCircle(bird.x + centre * 1.4, bird.y + centre * 0.7, centre * 0.25, fill('#ffffff'));
  canvas.drawCircle(bird.x + centre * 1.48, bird.y + centre * 0.7, centre * 0.12, fill('#16324f'));

  canvas.drawCircle(stressDot.x + 16, stressDot.y + 16, 16, fill('#ffffff'));

  surface.flush();
  return { image: surface.makeImageSnapshot(), columnTop, columnBottom, bird, stressDot };
}
