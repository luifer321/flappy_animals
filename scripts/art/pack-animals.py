#!/usr/bin/env python3
"""Packs the animal parts in art/raw into the game atlas.

Writes assets/game/animals.png, src/game/rendering/animal-atlas.json and a
preview with the hitbox drawn on top. Uses only the standard library.
Run from the project root: python3 scripts/art/pack-animals.py
"""

import json

from png import load, save

MASTER = 1024
CELL = 256
GUTTER = 4
# A cell covers 48 world units, and the body circle should be 32 of them.
CELL_WORLD = 48
BODY_WORLD = 32
HIT_RADIUS_WORLD = 13

# Measured on each master, in master pixels: the body circle and the wing pivot.
ANIMALS = [
    {'name': 'chick', 'body': (520, 540, 680), 'pivot': (469, 592)},
    {'name': 'penguin', 'body': (537, 540, 680), 'pivot': (439, 572)},
    {'name': 'fox', 'body': (520, 545, 670), 'pivot': (469, 573)},
]
PARTS = ['body', 'wing']


def crop_scale(source, centre_x, centre_y, size):
    """Averages a square of the master down to one cell, weighting colour by alpha."""
    samples = 4
    step = size / CELL
    left, top = centre_x - size / 2, centre_y - size / 2
    cell = bytearray(CELL * CELL * 4)
    for y in range(CELL):
        for x in range(CELL):
            red = green = blue = alpha = 0
            for j in range(samples):
                source_y = int(top + (y + (j + 0.5) / samples) * step)
                if not 0 <= source_y < MASTER:
                    continue
                for i in range(samples):
                    source_x = int(left + (x + (i + 0.5) / samples) * step)
                    if not 0 <= source_x < MASTER:
                        continue
                    o = (source_y * MASTER + source_x) * 4
                    a = source[o + 3]
                    red += source[o] * a
                    green += source[o + 1] * a
                    blue += source[o + 2] * a
                    alpha += a
            if alpha:
                o = (y * CELL + x) * 4
                cell[o] = round(red / alpha)
                cell[o + 1] = round(green / alpha)
                cell[o + 2] = round(blue / alpha)
                cell[o + 3] = round(alpha / samples ** 2)
    return cell


def clipped_pixels(source, centre_x, centre_y, size):
    """Counts visible master pixels that fall outside the cropped square."""
    half = size / 2
    return sum(
        1
        for y in range(MASTER)
        for x in range(MASTER)
        if source[(y * MASTER + x) * 4 + 3] > 40
        and (abs(x - centre_x) > half or abs(y - centre_y) > half)
    )


def main():
    width = len(ANIMALS) * (CELL + GUTTER) + GUTTER
    height = len(PARTS) * (CELL + GUTTER) + GUTTER
    atlas = bytearray(width * height * 4)
    preview = bytearray(bytes((0x8E, 0xCA, 0xE6, 255)) * (len(ANIMALS) * CELL * CELL))
    preview_width = len(ANIMALS) * CELL
    layout = []

    for column, animal in enumerate(ANIMALS):
        name = animal['name']
        centre_x, centre_y, diameter = animal['body']
        size = diameter * CELL_WORLD / BODY_WORLD
        entry = {'name': name}
        for row, part in enumerate(PARTS):
            width_, height_, source = load(f'art/raw/animal_{name}_{part}.png')
            if (width_, height_) != (MASTER, MASTER):
                raise SystemExit(f'{name} {part}: expected a {MASTER} px master')
            lost = clipped_pixels(source, centre_x, centre_y, size)
            if lost:
                raise SystemExit(f'{name} {part}: {lost} pixels would be cut off')
            cell = crop_scale(source, centre_x, centre_y, size)
            x = GUTTER + column * (CELL + GUTTER)
            y = GUTTER + row * (CELL + GUTTER)
            for line in range(CELL):
                start = ((y + line) * width + x) * 4
                atlas[start:start + CELL * 4] = cell[line * CELL * 4:(line + 1) * CELL * 4]
            entry[part] = {'x': x, 'y': y}
            for py in range(CELL):
                for px in range(CELL):
                    s = (py * CELL + px) * 4
                    a = cell[s + 3] / 255
                    if a:
                        d = (py * preview_width + column * CELL + px) * 4
                        for c in range(3):
                            preview[d + c] = round(cell[s + c] * a + preview[d + c] * (1 - a))
        pivot_x, pivot_y = animal['pivot']
        entry['pivot'] = {
            'x': round((pivot_x - centre_x) * CELL / size + CELL / 2, 2),
            'y': round((pivot_y - centre_y) * CELL / size + CELL / 2, 2),
        }
        layout.append(entry)

        radius = HIT_RADIUS_WORLD * CELL / CELL_WORLD
        for py in range(CELL):
            for px in range(CELL):
                distance = ((px - CELL / 2) ** 2 + (py - CELL / 2) ** 2) ** 0.5
                if abs(distance - radius) < 1:
                    d = (py * preview_width + column * CELL + px) * 4
                    preview[d:d + 4] = bytes((220, 0, 90, 255))

    save('assets/game/animals.png', width, height, atlas)
    save('art/previews/animals_hitbox.png', preview_width, CELL, preview)
    with open('src/game/rendering/animal-atlas.json', 'w') as file:
        json.dump({'cell': CELL, 'cellWorld': CELL_WORLD, 'animals': layout}, file, indent=2)
        file.write('\n')
    print(f'atlas {width}x{height}', layout)


if __name__ == '__main__':
    main()
