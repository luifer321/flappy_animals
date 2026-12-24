#!/usr/bin/env python3
"""Packs every animal's poses into the game atlas.

Writes assets/game/animals.png, src/game/rendering/animal-atlas.json and a
preview with the hitbox drawn on top. Uses only the standard library.
Run from the project root: python3 scripts/art/pack-animals.py
"""

import json
import math

from png import load, save

CELL = 256
GUTTER = 4
# A cell covers this many world units, leaving room for tails and feet.
CELL_WORLD = 60
HIT_RADIUS_WORLD = 13

# World units per source pixel. Figures on one sheet share a scale; the standing
# masters are matched to their sheet by eye size.
MASTER_SCALE = 32 / 680
CHICK_SCALE = 0.1045
PENGUIN_SCALE = 0.1016
FOX_SCALE = 0.12

FOX_SHEET = 'art/concepts/character_poses_v1.png'
BIRD_SHEET = 'art/concepts/bird_poses_v1.png'


def pose(source, figure, centre, scale, rotate=0, recolor_below=None):
    """
    figure: index on a sheet, counted by row and then left to right, or None for
    a single image. centre: the point that sits on the hitbox, measured from the
    figure's top left corner. rotate: degrees, positive turns the nose down.
    recolor_below: removes the fox's dark socks under this height in the figure.
    """
    return dict(source=source, figure=figure, centre=centre, scale=scale,
                rotate=rotate, recolor_below=recolor_below)


PENGUIN_LEAP = pose(BIRD_SHEET, 2, (225, 180), PENGUIN_SCALE)

ANIMALS = [
    ('chick', {
        'ready': pose('art/raw/animal_chick_v1.png', None, (520, 540), MASTER_SCALE),
        'leap': pose(BIRD_SHEET, 0, (215, 190), CHICK_SCALE),
        'drop': pose(BIRD_SHEET, 1, (195, 190), CHICK_SCALE),
    }),
    ('penguin', {
        'ready': pose('art/raw/animal_penguin_v1.png', None, (537, 540), MASTER_SCALE),
        'leap': PENGUIN_LEAP,
        # There is no falling art: the leap is tipped nose down instead.
        'drop': {**PENGUIN_LEAP, 'rotate': 34},
    }),
    ('fox', {
        'ready': pose(FOX_SHEET, 0, (215, 172), FOX_SCALE, recolor_below=225),
        'leap': pose(FOX_SHEET, 1, (232, 167), FOX_SCALE, recolor_below=215),
        'drop': pose(FOX_SHEET, 2, (210, 200), FOX_SCALE, recolor_below=225),
    }),
]
# 'rest' is made from 'drop' while packing.
POSES = ['ready', 'leap', 'drop', 'rest']

SOCK = (177, 72, 39)
SOCK_SHADE = (125, 52, 39)
FOX_SHADE = (210, 77, 35)
FOX_ORANGE = (237, 102, 44)
NAVY = (20, 44, 69)


def components(width, height, pixels):
    """Separate figures on a sheet, as lists of pixel indices."""
    seen = bytearray(width * height)
    found = []
    for start in range(width * height):
        if seen[start] or pixels[start * 4 + 3] <= 40:
            continue
        stack, members = [start], []
        seen[start] = 1
        while stack:
            p = stack.pop()
            members.append(p)
            x = p % width
            for q in (p - 1 if x else -1, p + 1 if x < width - 1 else -1, p - width, p + width):
                if 0 <= q < width * height and not seen[q] and pixels[q * 4 + 3] > 40:
                    seen[q] = 1
                    stack.append(q)
        if len(members) > 2000:
            found.append(members)

    def order(members):
        xs = [p % width for p in members]
        ys = [p // width for p in members]
        return ((min(ys) + max(ys)) // 2 > height // 2, min(xs))

    return sorted(found, key=order)


sheets = {}


def figure_image(spec):
    """Returns (width, height, pixels, left, top) holding only the wanted figure."""
    path, index = spec['source'], spec['figure']
    if path not in sheets:
        width, height, pixels = load(path)
        figures = components(width, height, pixels) if index is not None else []
        sheets[path] = (width, height, pixels, figures)
    width, height, pixels, figures = sheets[path]
    if index is None:
        return width, height, pixels, 0, 0

    members = figures[index]
    others = {p for i, other in enumerate(figures) if i != index for p in other}
    xs = [p % width for p in members]
    ys = [p // width for p in members]
    left, top = min(xs), min(ys)
    # A small margin keeps the soft outer edge.
    margin = 3
    box_width = max(xs) - left + 1 + 2 * margin
    box_height = max(ys) - top + 1 + 2 * margin
    image = bytearray(box_width * box_height * 4)
    for y in range(box_height):
        for x in range(box_width):
            source_x, source_y = left - margin + x, top - margin + y
            p = source_y * width + source_x
            if 0 <= source_x < width and 0 <= source_y < height and p not in others:
                image[(y * box_width + x) * 4:(y * box_width + x) * 4 + 4] = pixels[p * 4:p * 4 + 4]
    return box_width, box_height, image, -margin, -margin


def blend_amount(colour, start, end):
    """How far colour lies from start to end, and how far it is off that line."""
    line = [e - s for s, e in zip(start, end)]
    amount = sum((c - s) * d for c, s, d in zip(colour, start, line)) / sum(d * d for d in line)
    amount = max(0, min(1, amount))
    off = math.dist(colour, [s + amount * d for s, d in zip(start, line)])
    return amount, off


def remove_socks(width, height, pixels, first_row):
    image = bytearray(pixels)
    for o in range(max(0, first_row) * width * 4, width * height * 4, 4):
        if not image[o + 3]:
            continue
        colour = image[o:o + 3]
        # Edges between a sock and the outline keep the same mix with orange.
        to_outline, off = blend_amount(colour, SOCK, NAVY)
        if off < 10 and to_outline < 0.75:
            image[o:o + 3] = bytes(
                round(a + (b - a) * to_outline) for a, b in zip(FOX_ORANGE, NAVY)
            )
        elif blend_amount(colour, SOCK, FOX_ORANGE)[1] < 8:
            image[o:o + 3] = bytes(FOX_ORANGE)
        elif blend_amount(colour, SOCK_SHADE, SOCK)[1] < 12:
            image[o:o + 3] = bytes(FOX_SHADE)
    return image


def render_cell(spec):
    width, height, pixels, left, top = figure_image(spec)
    centre_x, centre_y = spec['centre'][0] - left, spec['centre'][1] - top
    if spec['recolor_below'] is not None:
        pixels = remove_socks(width, height, pixels, spec['recolor_below'] - top)

    scale = spec['scale']
    cos = math.cos(math.radians(spec['rotate']))
    sin = math.sin(math.radians(spec['rotate']))
    cell_per_world = CELL / CELL_WORLD

    for y in range(height):
        for x in range(width):
            if pixels[(y * width + x) * 4 + 3] <= 40:
                continue
            dx, dy = (x - centre_x) * scale, (y - centre_y) * scale
            if max(abs(cos * dx - sin * dy), abs(sin * dx + cos * dy)) > CELL_WORLD / 2:
                raise SystemExit(f"{spec['source']}: a figure does not fit its cell")

    samples = 4
    cell = bytearray(CELL * CELL * 4)
    for y in range(CELL):
        for x in range(CELL):
            red = green = blue = alpha = 0
            for j in range(samples):
                for i in range(samples):
                    dx = (x + (i + 0.5) / samples - CELL / 2) / cell_per_world
                    dy = (y + (j + 0.5) / samples - CELL / 2) / cell_per_world
                    source_x = math.floor(centre_x + (cos * dx + sin * dy) / scale)
                    source_y = math.floor(centre_y + (-sin * dx + cos * dy) / scale)
                    if not (0 <= source_x < width and 0 <= source_y < height):
                        continue
                    o = (source_y * width + source_x) * 4
                    a = pixels[o + 3]
                    red += pixels[o] * a
                    green += pixels[o + 1] * a
                    blue += pixels[o + 2] * a
                    alpha += a
            if alpha:
                o = (y * CELL + x) * 4
                cell[o:o + 4] = bytes((
                    round(red / alpha),
                    round(green / alpha),
                    round(blue / alpha),
                    round(alpha / samples ** 2),
                ))
    return cell


def rest_on_ground(drop):
    """Raises the landed figure until its feet are level with the hitbox."""
    lowest = max(
        y for y in range(CELL)
        if any(drop[(y * CELL + x) * 4 + 3] > 128 for x in range(CELL))
    )
    ground = CELL / 2 + HIT_RADIUS_WORLD * CELL / CELL_WORLD
    shift = max(0, round(lowest - ground))
    return drop[shift * CELL * 4:] + bytearray(shift * CELL * 4)


def main():
    width = len(ANIMALS) * (CELL + GUTTER) + GUTTER
    height = len(POSES) * (CELL + GUTTER) + GUTTER
    atlas = bytearray(width * height * 4)
    preview_width, preview_height = len(ANIMALS) * CELL, len(POSES) * CELL
    preview = bytearray(bytes((0x8E, 0xCA, 0xE6, 255)) * (preview_width * preview_height))
    radius = HIT_RADIUS_WORLD * CELL / CELL_WORLD
    layout = []

    for column, (name, poses) in enumerate(ANIMALS):
        entry = {'name': name, 'poses': {}}
        for row, pose_name in enumerate(POSES):
            if pose_name == 'rest':
                cell = rest_on_ground(render_cell(poses['drop']))
            else:
                cell = render_cell(poses[pose_name])
            x = GUTTER + column * (CELL + GUTTER)
            y = GUTTER + row * (CELL + GUTTER)
            for line in range(CELL):
                start = ((y + line) * width + x) * 4
                atlas[start:start + CELL * 4] = cell[line * CELL * 4:(line + 1) * CELL * 4]
            entry['poses'][pose_name] = {'x': x, 'y': y}

            for py in range(CELL):
                for px in range(CELL):
                    s = (py * CELL + px) * 4
                    d = ((row * CELL + py) * preview_width + column * CELL + px) * 4
                    a = cell[s + 3] / 255
                    for c in range(3):
                        preview[d + c] = round(cell[s + c] * a + preview[d + c] * (1 - a))
                    if abs(math.hypot(px - CELL / 2, py - CELL / 2) - radius) < 1:
                        preview[d:d + 4] = bytes((220, 0, 90, 255))
        layout.append(entry)

    save('assets/game/animals.png', width, height, atlas)
    save('art/previews/animals_hitbox.png', preview_width, preview_height, preview)
    with open('src/game/rendering/animal-atlas.json', 'w') as file:
        json.dump({'cell': CELL, 'cellWorld': CELL_WORLD, 'animals': layout}, file, indent=2)
        file.write('\n')
    print(f'atlas {width}x{height}')


if __name__ == '__main__':
    main()
