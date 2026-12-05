"""Bakes the light order form's lower background into one opaque JPEG band: stone-band-light.jpg.

    python3 bake-band.py          (needs numpy and Pillow; run before THEME=light node build.cjs)

The light price list's option A, fitted to the order form: paper, the price list's two lower
glows (a faint brown one and a bronze one rising from the bottom-left corner), and the etched stone
ridge (stone-etched.jpg) toned deep bronze and multiplied in, at the price list's scale (110 mm
wide) in the bottom-left corner. The band is 210 x 100 mm at 150 dpi and every edge it shares
with the page is plain paper, so it meets the page with no seam and needs no alpha.

The order form's compound list runs to 273 mm, so the stone sits lower than on the price list:
its top is at TOP mm and its dark crest runs under the "how to order" line, left of the
research-use line. Wherever the ridge's ink reaches text, it is held just light enough for that
text to keep MIN_CONTRAST over the band's darkest pixel (see TEXT). Nothing is behind a field:
the lowest field ends at 166 mm and the band starts at 197 mm.
"""
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
DPI = 150
MM = DPI / 25.4
PAGE_W, PAGE_H = 210.0, 297.0
BAND_H = 100.0                      # mm, the bottom of the page
PAPER = np.array([242, 237, 229], float)   # #F2EDE5
BRONZE_DEEP = np.array([124, 76, 36], float)  # #7C4C24
STONE_W, STONE_H = 110.0, 58.0      # the price list's stone, same scale
TOP = 271.0                          # mm from the page top to the stone's top edge
STRENGTH = 1.15                      # ink gain, as on the price list
MIN_CONTRAST = 4.6                   # held a little over WCAG AA's 4.5:1
FEATHER = 2.5                        # mm over which a hold fades back to the full ridge
PAD = 0.8                            # mm around each text box

# Text the ridge's ink can reach, from the light page's layout (mm: x0, y0, x1, y1) and its colour.
TEXT = [
    ((12.7, 280.6, 14.5, 286.4), (124, 76, 36)),   # "1" of the how-to-order line, bronze
    ((16.6, 281.7, 75.0, 285.4), (7, 6, 5)),       # "Tap to type & pick — no drawing needed"
    ((88.8, 280.6, 91.0, 286.4), (124, 76, 36)),   # "2"
    ((64.4, 288.3, 145.6, 291.2), (95, 88, 79)),   # research-use line, --muted-2
]

W, H = round(PAGE_W * MM), round(BAND_H * MM)
ys, xs = np.mgrid[0:H, 0:W].astype(float)
X = (xs + .5) / MM                          # mm from the page's left edge
Y = PAGE_H - BAND_H + (ys + .5) / MM        # mm from the page's top edge


def lum(rgb):
    c = np.asarray(rgb, float) / 255
    c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    return (c * np.array([.2126, .7152, .0722])).sum(axis=-1)


# 1. Paper and the price list's two lower glows, painted bottom-up as CSS paints a background list.
img = np.broadcast_to(PAPER, (H, W, 3)).copy()
for cx, cy, rx, ry, rgb, a0, stop in [
    (.50 * PAGE_W, PAGE_H, .50 * PAGE_W, .26 * PAGE_H, (124, 76, 36), .12, .70),
    (.18 * PAGE_W, PAGE_H, .62 * PAGE_W, .30 * PAGE_H, (200, 138, 78), .30, .70),
]:
    r = np.sqrt(((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2)
    a = (a0 * np.clip(1 - r / stop, 0, 1))[..., None]
    img = img * (1 - a) + np.array(rgb, float) * a

# 2. The ridge: the etching's ink toned deep bronze on white (1 = no ink), placed on the band.
src = np.asarray(Image.open(HERE / 'stone-etched.jpg').convert('RGB')).astype(float)
L = src.mean(axis=2)
t = np.clip((PAPER.mean() - L) / (PAPER.mean() - L.min()) * STRENGTH, 0, 1)
rw, rh = round(STONE_W * MM), round(STONE_H * MM)
t = np.asarray(Image.fromarray((t * 255).astype('uint8')).resize((rw, rh), Image.LANCZOS)).astype(float) / 255
ink = np.zeros((H, W))                       # ridge ink 0..1 on the band
top = round((TOP - (PAGE_H - BAND_H)) * MM)
ink[top:, :rw] = t[:H - top]
tone = 1 - BRONZE_DEEP / 255                 # how far full ink pulls each channel down

def shade(k):                                # the band with the ridge's ink scaled by k
    return img * (1 - (ink * k)[..., None] * tone)

# 3. Hold the ridge under text: per text box, the largest ink scale that keeps MIN_CONTRAST over
#    the box's darkest pixel, fading back to the full ridge over FEATHER mm.
hold = np.ones((H, W))
for (x0, y0, x1, y1), rgb in TEXT:
    need = MIN_CONTRAST * (lum(rgb) + .05) - .05          # the background luminance the text needs
    box = (X >= x0 - PAD) & (X <= x1 + PAD) & (Y >= y0 - PAD) & (Y <= y1 + PAD)
    if not (ink[box] > 0).any():
        continue
    lo, hi = 0.0, 1.0
    if lum(shade(1.0)[box]).min() >= need:
        continue
    for _ in range(30):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if lum(shade(mid)[box]).min() >= need else (lo, mid)
    k = lo
    dx = np.maximum(np.maximum(x0 - PAD - X, X - x1 - PAD), 0)
    dy = np.maximum(np.maximum(y0 - PAD - Y, Y - y1 - PAD), 0)
    f = np.clip(np.hypot(dx, dy) / FEATHER, 0, 1)
    f = f * f * (3 - 2 * f)                                # smoothstep
    hold = np.minimum(hold, k + (1 - k) * f)
    print(f'hold {k:.2f} under the text at x {x0}-{x1} mm, y {y0}-{y1} mm')

out = Image.fromarray(np.clip(shade(hold) + .5, 0, 255).astype('uint8'))
out.save(HERE / 'stone-band-light.jpg', quality=88, optimize=True, progressive=True)
print('stone-band-light.jpg', out.size)
