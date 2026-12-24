#!/usr/bin/env python3
"""Packs the animal parts in art/raw into the game atlas.

Writes assets/game/animals.png, src/game/rendering/animal-atlas.json and a
preview with the hitbox drawn on top. Uses only the standard library.
Run from the project root: python3 scripts/art/pack-animals.py
"""

import json
import os
import struct
import zlib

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


def load(path):
    data = open(path, 'rb').read()
    position, compressed = 8, b''
    while position < len(data):
        length = struct.unpack('>I', data[position:position + 4])[0]
        kind = data[position + 4:position + 8]
        chunk = data[position + 8:position + 8 + length]
        position += length + 12
        if kind == b'IHDR':
            header = struct.unpack('>IIBBBBB', chunk)
            if header[:4] != (MASTER, MASTER, 8, 6) or header[6] != 0:
                raise SystemExit(f'{path}: expected a {MASTER} px RGBA PNG')
        if kind == b'IDAT':
            compressed += chunk
    raw = zlib.decompress(compressed)
    stride = MASTER * 4
    previous, pixels, offset = bytearray(stride), bytearray(), 0
    for _ in range(MASTER):
        method = raw[offset]
        line = bytearray(raw[offset + 1:offset + 1 + stride])
        offset += stride + 1
        for i in range(stride):
            left = line[i - 4] if i >= 4 else 0
            up = previous[i]
            corner = previous[i - 4] if i >= 4 else 0
            if method == 1:
                line[i] = (line[i] + left) & 255
            elif method == 2:
                line[i] = (line[i] + up) & 255
            elif method == 3:
                line[i] = (line[i] + (left + up) // 2) & 255
            elif method == 4:
                guess = left + up - corner
                a, b, c = abs(guess - left), abs(guess - up), abs(guess - corner)
                nearest = left if a <= b and a <= c else up if b <= c else corner
                line[i] = (line[i] + nearest) & 255
        pixels += line
        previous = line
    return pixels


def save(path, width, height, pixels):
    def chunk(kind, content):
        checksum = zlib.crc32(kind + content) & 0xFFFFFFFF
        return struct.pack('>I', len(content)) + kind + content + struct.pack('>I', checksum)

    rows = b''.join(
        b'\x00' + bytes(pixels[y * width * 4:(y + 1) * width * 4]) for y in range(height)
    )
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'wb') as file:
        file.write(b'\x89PNG\r\n\x1a\n')
        file.write(chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)))
        file.write(chunk(b'IDAT', zlib.compress(rows, 9)))
        file.write(chunk(b'IEND', b''))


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
            source = load(f'art/raw/animal_{name}_{part}.png')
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
