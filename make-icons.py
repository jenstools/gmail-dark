"""Draws the icons: a light envelope on a dark tile."""
import struct, zlib, os

def png(size):
    s = 4  # supersample
    n = size * s
    px = [[(0, 0, 0, 0)] * n for _ in range(n)]
    def rrect(x0, y0, x1, y1, r, col):
        for y in range(int(y0), int(y1)):
            for x in range(int(x0), int(x1)):
                cx = min(max(x, x0 + r), x1 - r - 1)
                cy = min(max(y, y0 + r), y1 - r - 1)
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                    px[y][x] = col
    def line(x0, y0, x1, y1, w, col):
        steps = int(max(abs(x1 - x0), abs(y1 - y0))) * 2 + 1
        for i in range(steps + 1):
            t = i / steps
            cx, cy = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            for y in range(int(cy - w), int(cy + w) + 1):
                for x in range(int(cx - w), int(cx + w) + 1):
                    if 0 <= x < n and 0 <= y < n and (x - cx) ** 2 + (y - cy) ** 2 <= w * w:
                        px[y][x] = col
    u = n / 16
    dark = (26, 26, 26, 255)
    rrect(0, 0, n, n, 3.5 * u, dark)
    rrect(2.5 * u, 4 * u, 13.5 * u, 12 * u, 1.2 * u, (232, 234, 237, 255))
    line(3.4 * u, 5 * u, 8 * u, 8.6 * u, 0.55 * u, dark)
    line(12.6 * u, 5 * u, 8 * u, 8.6 * u, 0.55 * u, dark)
    rows = []
    for y in range(size):
        row = bytearray([0])
        for x in range(size):
            acc = [0, 0, 0, 0]
            for dy in range(s):
                for dx in range(s):
                    r, g, b, a = px[y * s + dy][x * s + dx]
                    acc[0] += r * a; acc[1] += g * a; acc[2] += b * a; acc[3] += a
            a = acc[3]
            row += bytes([acc[0] // a if a else 0, acc[1] // a if a else 0, acc[2] // a if a else 0, a // (s * s)])
        rows.append(bytes(row))
    def chunk(t, d):
        return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(b''.join(rows), 9)) + chunk(b'IEND', b''))

here = os.path.dirname(os.path.abspath(__file__))
for size in (16, 32, 48, 128):
    with open(os.path.join(here, 'icons', f'icon-{size}.png'), 'wb') as f:
        f.write(png(size))
