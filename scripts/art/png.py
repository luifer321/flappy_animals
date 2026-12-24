"""Minimal reading and writing of 8-bit RGBA PNG files, standard library only."""

import os
import struct
import zlib


def load(path):
    """Returns (width, height, pixels) with four bytes per pixel."""
    data = open(path, 'rb').read()
    position, compressed = 8, b''
    while position < len(data):
        length = struct.unpack('>I', data[position:position + 4])[0]
        kind = data[position + 4:position + 8]
        chunk = data[position + 8:position + 8 + length]
        position += length + 12
        if kind == b'IHDR':
            width, height, depth, colour, _, _, interlace = struct.unpack('>IIBBBBB', chunk)
            if (depth, colour, interlace) != (8, 6, 0):
                raise SystemExit(f'{path}: expected an 8-bit RGBA PNG')
        if kind == b'IDAT':
            compressed += chunk
    raw = zlib.decompress(compressed)
    stride = width * 4
    previous, pixels, offset = bytearray(stride), bytearray(), 0
    for _ in range(height):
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
    return width, height, pixels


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
