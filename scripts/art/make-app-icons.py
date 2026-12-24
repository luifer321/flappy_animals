#!/usr/bin/env python3
"""Builds the app icons and splash image from the game art.

Uses only the standard library. Run from the project root:
  python3 scripts/art/make-app-icons.py [leaping|standing] [output folder]
"""

import math
import sys

from png import load, save

SIZE = 1024
SKY = (0x8E, 0xCA, 0xE6)


def standing_chick():
    """The 1024 px master: sharp at every size."""
    width, height, pixels = load('art/raw/animal_chick_v1.png')
    return width, height, pixels, (147, 74, 865, 951)


def leaping_chick():
    """The top left figure of the pose sheet, about 400 px."""
    width, height, pixels = load('art/concepts/bird_poses_v1.png')
    image = bytearray(width * height * 4)
    # The figures do not overlap this quarter of the sheet.
    for y in range(height // 2):
        for x in range(width // 2):
            o = (y * width + x) * 4
            image[o:o + 4] = pixels[o:o + 4]
    return width, height, image, (77, 67, 479, 477)


FIGURES = {
    # name: (loader, tilt in degrees, negative raises the nose)
    'standing': (standing_chick, -14),
    'leaping': (leaping_chick, 0),
}


def place(canvas, canvas_width, canvas_height, image, centre, scale, degrees=0):
    """Draws image (width, height, pixels, box) with its box centred on centre."""
    width, height, pixels, (left, top, right, bottom) = image
    middle_x, middle_y = (left + right) / 2, (top + bottom) / 2
    cos, sin = math.cos(math.radians(degrees)), math.sin(math.radians(degrees))
    reach = int(math.hypot(right - left, bottom - top) * scale / 2) + 3
    samples = 3 if scale < 1 else 2
    for y in range(max(0, int(centre[1]) - reach), min(canvas_height, int(centre[1]) + reach)):
        for x in range(max(0, int(centre[0]) - reach), min(canvas_width, int(centre[0]) + reach)):
            red = green = blue = alpha = 0.0
            for j in range(samples):
                for i in range(samples):
                    dx = x + (i + 0.5) / samples - centre[0]
                    dy = y + (j + 0.5) / samples - centre[1]
                    u = middle_x + (cos * dx + sin * dy) / scale - 0.5
                    v = middle_y + (-sin * dx + cos * dy) / scale - 0.5
                    u0, v0 = math.floor(u), math.floor(v)
                    if not (0 <= u0 < width - 1 and 0 <= v0 < height - 1):
                        continue
                    fu, fv = u - u0, v - v0
                    for ou, ov, weight in (
                        (0, 0, (1 - fu) * (1 - fv)), (1, 0, fu * (1 - fv)),
                        (0, 1, (1 - fu) * fv), (1, 1, fu * fv),
                    ):
                        o = ((v0 + ov) * width + u0 + ou) * 4
                        a = pixels[o + 3] * weight
                        red += pixels[o] * a
                        green += pixels[o + 1] * a
                        blue += pixels[o + 2] * a
                        alpha += a
            if alpha <= 0:
                continue
            colour = (red / alpha, green / alpha, blue / alpha)
            over = alpha / samples ** 2 / 255
            o = (y * canvas_width + x) * 4
            under = canvas[o + 3] / 255
            total = over + under * (1 - over)
            for c in range(3):
                canvas[o + c] = round(
                    (colour[c] * over + canvas[o + c] * under * (1 - over)) / total
                )
            canvas[o + 3] = round(total * 255)


def transparent():
    return bytearray(SIZE * SIZE * 4)


def meadow():
    """Sky with the Sunny Meadow hills along the bottom."""
    canvas = bytearray(bytes((*SKY, 255)) * (SIZE * SIZE))
    for name, lift in (('far', 70), ('near', 0)):
        width, height, pixels = load(f'art/raw/meadow_{name}.png')
        scale = 1.25
        place(canvas, SIZE, SIZE, (width, height, pixels, (0, 0, width, height)),
              (SIZE / 2, SIZE - lift - height * scale / 2), scale)
    # The hill images fade out in their last rows, so repeat the row above them.
    row = SIZE * 4
    solid = canvas[(SIZE - 16) * row:(SIZE - 15) * row]
    for y in range(SIZE - 15, SIZE):
        canvas[y * row:(y + 1) * row] = solid
    return canvas


def chick_on(canvas, variant, height, centre):
    loader, tilt = FIGURES[variant]
    image = loader()
    left, top, right, bottom = image[3]
    scale = height / max(right - left, bottom - top)
    place(canvas, SIZE, SIZE, image, centre, scale, tilt)
    return canvas


def monochrome(figure):
    """A white shape for Android themed icons; the dark lines are cut out."""
    out = bytearray(figure)
    for o in range(0, len(out), 4):
        dark = out[o] < 90 and out[o + 1] < 100
        out[o:o + 4] = bytes((255, 255, 255, 0 if dark else out[o + 3]))
    return out


def shrink(pixels, size):
    out = bytearray(size * size * 4)
    step = SIZE / size
    for y in range(size):
        for x in range(size):
            total = [0, 0, 0, 0]
            count = 0
            for v in range(int(y * step), int((y + 1) * step)):
                for u in range(int(x * step), int((x + 1) * step)):
                    o = (v * SIZE + u) * 4
                    for c in range(4):
                        total[c] += pixels[o + c]
                    count += 1
            out[(y * size + x) * 4:(y * size + x) * 4 + 4] = bytes(round(t / count) for t in total)
    return out


def main():
    variant = sys.argv[1] if len(sys.argv) > 1 else 'leaping'
    folder = sys.argv[2] if len(sys.argv) > 2 else 'assets/images'

    background = meadow()
    icon = chick_on(bytearray(background), variant, 780, (522, 508))
    save(f'{folder}/icon.png', SIZE, SIZE, icon)
    save(f'{folder}/splash-icon.png', SIZE, SIZE,
         chick_on(transparent(), variant, 880, (512, 512)))
    # Android masks the edges, so the chick stays inside the middle two thirds.
    foreground = chick_on(transparent(), variant, 580, (516, 512))
    save(f'{folder}/android-icon-foreground.png', SIZE, SIZE, foreground)
    save(f'{folder}/android-icon-background.png', SIZE, SIZE, background)
    save(f'{folder}/android-icon-monochrome.png', SIZE, SIZE, monochrome(foreground))
    save(f'{folder}/favicon.png', 48, 48, shrink(icon, 48))
    print(f'wrote {variant} icons to {folder}')


if __name__ == '__main__':
    main()
