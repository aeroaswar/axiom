"""Draws the light stone used in the corner of the light-mode order form.

The storefront's stone photographs are shared by the website, price list and
invoice; this one is generated here so the order form has a stone of its own:
a low ledge of stacked, weathered limestone slabs on the ivory "stone paper"
ground (#F0EEE8), lit from the upper right, stepping down from the left.

Deterministic: the same SEED always gives the same image. Change SEED (or the
slab list) for a different structure.
Writes stone-light.jpg next to this file. Requires: numpy, pymupdf
"""
from pathlib import Path

import numpy as np
import pymupdf

SEED = 1032
W, H = 1600, 870                      # ~118 x 64 mm at the order form's corner
PAPER = np.array([240, 238, 232])     # --stone-paper #F0EEE8
STONE = np.array([222, 213, 198])     # pale warm limestone
HERE = Path(__file__).parent
rng = np.random.default_rng(SEED)


def noise2(h, w, cells):
    """Smooth value noise: a coarse random grid, upsampled with smoothstep interpolation."""
    gh, gw = cells + 2, int(cells * w / h) + 2
    g = rng.random((gh, gw))
    y = np.linspace(0, cells, h, endpoint=False)
    x = np.linspace(0, gw - 2, w, endpoint=False)
    y0, x0 = y.astype(int), x.astype(int)
    fy, fx = y - y0, x - x0
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    a, b = g[y0][:, x0], g[y0][:, x0 + 1]
    c, d = g[y0 + 1][:, x0], g[y0 + 1][:, x0 + 1]
    top = a + (b - a) * fx
    bot = c + (d - c) * fx
    return top + (bot - top) * fy[:, None]


def fractal2(h, w, base=3, octaves=6):
    out, amp, tot = np.zeros((h, w)), 1.0, 0.0
    for o in range(octaves):
        out += amp * noise2(h, w, base * 2 ** o)
        tot += amp
        amp *= 0.55
    return out / tot


def noise1(n, cells, octaves=5):
    out, amp, tot = np.zeros(n), 1.0, 0.0
    for o in range(octaves):
        k = cells * 2 ** o
        g = rng.random(k + 2)
        x = np.linspace(0, k, n, endpoint=False)
        x0 = x.astype(int)
        f = x - x0
        f = f * f * (3 - 2 * f)
        out += amp * (g[x0] + (g[x0 + 1] - g[x0]) * f)
        tot += amp
        amp *= 0.5
    return out / tot - 0.5


xs = np.arange(W)
yy = np.arange(H)[:, None]

# Surface shared by every slab: broad mottling, a rough bump map lit from the upper right,
# fine grain and sparse small pits
mottle = fractal2(H, W, base=3)
bump = fractal2(H, W, base=10, octaves=7)
gy, gx = np.gradient(bump * 90.0)
relief = np.clip(1 + 0.32 * (-0.75 * gx + 0.65 * gy), 0.80, 1.12)   # light from upper right
grain = fractal2(H, W, base=90, octaves=2)
pits = np.clip((fractal2(H, W, base=140, octaves=2) - 0.70) * 6, 0, 1)

img = np.broadcast_to(PAPER, (H, W, 3)).astype(float).copy()
# A soft pool of light on the paper from the upper right
glow = np.exp(-(((xs[None, :] - W * 0.85) / (W * 0.6)) ** 2 + ((yy - H * 0.1) / (H * 0.7)) ** 2))
img += (glow[..., None] * 6) - 3

# Slabs, back to front: (top edge at the left as a fraction of H, how far right it reaches, thickness)
SLABS = [(0.30, 0.42, 0.16), (0.46, 0.62, 0.15), (0.60, 0.80, 0.14), (0.74, 1.05, 0.30)]
for i, (top, reach, thick) in enumerate(SLABS):
    end = reach * W
    # Top edge: gently falling to the right, with an eroded profile
    edge = H * top + (xs / W) * H * 0.05 + noise1(W, 5) * H * 0.05 + noise1(W, 50, 3) * H * 0.010
    # The slab's right end crumbles back in a rough, rounded curve
    fall = np.clip((xs - (end - W * 0.09)) / (W * 0.09), 0, 1)
    edge = edge + fall ** 2 * H * 0.9 + noise1(W, 40, 3) * fall * H * 0.04
    face_h = H * thick * (0.30 + 0.10 * (noise1(W, 4)[None, :] + 0.5))   # the lit upper surface
    d = yy - edge[None, :]
    inside = d >= 0
    on_top = inside & (d < face_h)

    # Tops catch the light; the front face is a little darker and darkens slowly downward
    depth = np.clip((d - face_h) / (H * thick), 0, 1.4)
    shade = np.where(on_top, 1.04, 0.95 - 0.06 * depth)
    # Rounded lip between top and front, and a soft occlusion shadow under the slab above
    shade = shade + 0.04 * np.exp(-((d - face_h) / 6.0) ** 2) - 0.07 * np.exp(-((d - face_h) / 2.5) ** 2) * (d > face_h)
    shade = shade - 0.10 * np.exp(-d / 5.0) * (i > 0)
    # Faint horizontal bedding on the front face
    bedding = 0.018 * np.sin((yy + noise1(W, 8)[None, :] * 50) / (2.6 + 0.6 * i)) * (d > face_h)

    tone = STONE * (0.96 + 0.08 * mottle[..., None]) * ((shade + bedding) * relief)[..., None]
    tone = tone * (1 - 0.04 * grain[..., None]) * (1 - 0.16 * pits[..., None])
    # Feather the outline by a pixel so the edge isn't cut out
    a = np.clip(d / 1.5, 0, 1)[..., None]
    img = img * (1 - a) + tone * a

img = np.clip(img, 0, 255).astype(np.uint8)
pix = pymupdf.Pixmap(pymupdf.csRGB, W, H, img.tobytes(), False)
out = HERE / "stone-light.jpg"
pix.save(out, jpg_quality=82)
print(f"{out.name}: {W}x{H}, seed {SEED}, {out.stat().st_size // 1024} KB")
