#!/usr/bin/env python3
"""Turns the environment images in art/raw into game textures.

Writes assets/game/<theme>_{columns,far,near}.png and
src/game/rendering/environment-atlas.json. Uses only the standard library.
Run from the project root: python3 scripts/art/pack-environments.py
"""

import json

from png import load, save

THEMES = ['meadow', 'frosty']
SNOW_CAPPED = {'frosty'}
GUTTER = 4
# Texture pixels per world unit for the columns.
SCALE = 3
COLUMN_HEIGHT_WORLD = 640
# The post covers the 60 unit obstacle; only the cap overhangs it.
SHAFT_WORLD = 59
CAP_WORLD = 66
DOT = 16 * SCALE


def opaque_span(width, pixels, y):
    xs = [x for x in range(width) if pixels[(y * width + x) * 4 + 3] > 128]
    return xs[0], xs[-1] + 1


def build_post(theme):
    """The bottom column: cap at the top, resampled to the column size."""
    width, height, pixels = load(f'art/raw/{theme}_post.png')
    cap_left, cap_right = opaque_span(width, pixels, 100)
    shaft_left, shaft_right = opaque_span(width, pixels, 600)
    cap_width = cap_right - cap_left
    cap_end = next(
        y for y in range(100, height)
        if (lambda span: span[1] - span[0])(opaque_span(width, pixels, y)) < cap_width * 0.9
    )
    centre = (shaft_left + shaft_right) / 2

    out_width = CAP_WORLD * SCALE
    out_height = COLUMN_HEIGHT_WORLD * SCALE
    post = bytearray(out_width * out_height * 4)
    samples = 3
    for y in range(out_height):
        for x in range(out_width):
            red = green = blue = alpha = 0
            for j in range(samples):
                source_y = int((y + (j + 0.5) / samples) * height / out_height)
                # Source pixels per output pixel, separately for cap and shaft.
                if source_y < cap_end:
                    step = cap_width / (CAP_WORLD * SCALE)
                else:
                    step = (shaft_right - shaft_left) / (SHAFT_WORLD * SCALE)
                for i in range(samples):
                    offset = x + (i + 0.5) / samples - out_width / 2
                    source_x = int(centre + offset * step)
                    if not 0 <= source_x < width:
                        continue
                    o = (source_y * width + source_x) * 4
                    a = pixels[o + 3]
                    red += pixels[o] * a
                    green += pixels[o + 1] * a
                    blue += pixels[o + 2] * a
                    alpha += a
            if alpha:
                o = (y * out_width + x) * 4
                post[o:o + 4] = bytes((
                    round(red / alpha),
                    round(green / alpha),
                    round(blue / alpha),
                    round(alpha / samples ** 2),
                ))
    return out_width, out_height, post, round(cap_end * out_height / height)


def mirror_cap(column, width, cap_rows):
    """Makes the cap symmetrical, so that a hanging cap has no snow under it."""
    cap = bytearray(column)
    for y in range(cap_rows // 2):
        mirrored = cap_rows - 1 - y
        cap[y * width * 4:(y + 1) * width * 4] = column[mirrored * width * 4:(mirrored + 1) * width * 4]
    return cap


def paste(target, target_width, source, width, height, left, top):
    for y in range(height):
        start = ((top + y) * target_width + left) * 4
        target[start:start + width * 4] = source[y * width * 4:(y + 1) * width * 4]


def build_columns(theme):
    width, height, bottom, cap_rows = build_post(theme)
    hanging = mirror_cap(bottom, width, cap_rows) if theme in SNOW_CAPPED else bottom
    flipped = bytearray()
    for y in range(height - 1, -1, -1):
        flipped += hanging[y * width * 4:(y + 1) * width * 4]

    # The dot only exists for the renderer stress test.
    dot = bytearray(DOT * DOT * 4)
    for y in range(DOT):
        for x in range(DOT):
            if (x + 0.5 - DOT / 2) ** 2 + (y + 0.5 - DOT / 2) ** 2 <= (DOT / 2) ** 2:
                dot[(y * DOT + x) * 4:(y * DOT + x) * 4 + 4] = b'\xff\xff\xff\xff'

    atlas_width = 2 * (width + GUTTER) + DOT + 2 * GUTTER
    atlas_height = height + 2 * GUTTER
    atlas = bytearray(atlas_width * atlas_height * 4)
    top_x, bottom_x, dot_x = GUTTER, width + 2 * GUTTER, 2 * width + 3 * GUTTER
    paste(atlas, atlas_width, flipped, width, height, top_x, GUTTER)
    paste(atlas, atlas_width, bottom, width, height, bottom_x, GUTTER)
    paste(atlas, atlas_width, dot, DOT, DOT, dot_x, GUTTER)
    save(f'assets/game/{theme}_columns.png', atlas_width, atlas_height, atlas)

    def rect(x, w, h):
        return {'x': x, 'y': GUTTER, 'width': w, 'height': h}

    return {
        'columnTop': rect(top_x, width, height),
        'columnBottom': rect(bottom_x, width, height),
        'stressDot': rect(dot_x, DOT, DOT),
    }


def build_layer(theme, name):
    """Crops the empty sky off a background strip."""
    width, height, pixels = load(f'art/raw/{theme}_{name}.png')
    top = next(
        y for y in range(height)
        if any(pixels[(y * width + x) * 4 + 3] > 8 for x in range(width))
    )
    top = max(0, top - 2)
    save(f'assets/game/{theme}_{name}.png', width, height - top, pixels[top * width * 4:])
    return {'width': width, 'height': height - top}


def main():
    layout = {'scale': SCALE, 'columnWidthWorld': CAP_WORLD, 'themes': {}}
    for theme in THEMES:
        # Every theme's column atlas has the same layout.
        layout.update(build_columns(theme))
        layout['themes'][theme] = {
            'far': build_layer(theme, 'far'),
            'near': build_layer(theme, 'near'),
        }
    with open('src/game/rendering/environment-atlas.json', 'w') as file:
        json.dump(layout, file, indent=2)
        file.write('\n')
    print(layout)


if __name__ == '__main__':
    main()
