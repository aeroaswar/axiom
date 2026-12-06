"""Relabel the Selank + Semax spray photograph as Adamax 1032 Da.

Made assets/stone-adamax-1032-da.png with:
  git lfs pull --include="storefront/assets/stone-selank-plus-semax.png,storefront/assets/stone-adamax.png"
  python3 tools/relabel_spray.py assets/stone-adamax-1032-da.png

The Selank + Semax label already has a two-line name. Both name lines and the QTY value are erased, each column
filled from the label just above and below it. "ADAMAX" and "10 mg" are taken from the Adamax spray label itself
(the name scaled from its 31px caps to these 29.5px); "1032 Da" is drawn in Futura Medium, thinned to the label's
weight, because no label shows these glyphs in the name face. The bottle, wordmark, rules, icon, dose line and stone
keep their original pixels. Boxes are measured on these two 1254px photographs only. Needs Pillow and NumPy, and
Futura from macOS."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ASSETS = Path(__file__).resolve().parent.parent / 'assets'
FUTURA, ERODE = '/System/Library/Fonts/Supplemental/Futura.ttc', 7
TEXT = np.array([246, 241, 230.])  # the label's off-white, measured
rng = np.random.default_rng(7)


def rgb(name):
    return np.asarray(Image.open(ASSETS / name).convert('RGB')).astype(float)


def erase(img, x0, y0, x1, y1, pad=4):
    """Fill a box column by column, blending the label just above it into the label just below it."""
    top, bottom = img[y0 - pad - 3:y0 - pad].mean(axis=0), img[y1 + pad:y1 + pad + 3].mean(axis=0)
    for i, y in enumerate(range(y0, y1)):
        t = (i + .5) / (y1 - y0)
        img[y, x0:x1] = top[x0:x1] * (1 - t) + bottom[x0:x1] * t
    img[y0:y1, x0:x1] += rng.normal(0, 1.2, img[y0:y1, x0:x1].shape)


def lettering(src, x0, y0, x1, y1):
    """How much of each pixel is lettering, ignoring the label's own faint texture."""
    lum = src[y0:y1, x0:x1].mean(axis=2)
    bg = np.median(lum[lum < 60]) if (lum < 60).any() else 17
    return np.clip((lum - bg - 14) / (250 - bg - 14), 0, 1)


def place(img, alpha, x, y):
    h, w = alpha.shape
    img[y:y + h, x:x + w] = img[y:y + h, x:x + w] * (1 - alpha[..., None]) + TEXT * alpha[..., None]


def scaled(alpha, f):
    im = Image.fromarray((alpha * 255).astype(np.uint8))
    return np.asarray(im.resize((round(im.width * f), round(im.height * f)), Image.LANCZOS)).astype(float) / 255


def drawn(text, cap):
    font = ImageFont.truetype(FUTURA, 200, index=0)
    capbox = font.getbbox('H'); l, t, r, b = font.getbbox(text)
    big = Image.new('L', (r - l + 40, b - capbox[1] + 40), 0)
    ImageDraw.Draw(big).text((20 - l, 20 - capbox[1]), text, font=font, fill=255)
    big = big.filter(ImageFilter.MinFilter(ERODE))
    k = cap / (capbox[3] - capbox[1])
    small = big.resize((round(big.width * k), round(big.height * k)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.45))
    return np.asarray(small).astype(float) / 255


if __name__ == '__main__':
    base, donor = rgb('stone-selank-plus-semax.png'), rgb('stone-adamax.png')
    img = base.copy()
    erase(img, 498, 760, 712, 836)  # both name lines; the spray icon stays
    erase(img, 566, 851, 644, 883)  # the QTY value
    f = 29.5 / 31
    place(img, scaled(lettering(donor, 506, 762, 683, 798), f), 502 - round(3 * f), 764 - round(3 * f))
    place(img, lettering(donor, 572, 824, 641, 853), 568, 852)
    line = drawn('1032 Da', 28.5)
    cols, rows = np.nonzero(line.max(axis=0) > .3)[0], np.nonzero(line.max(axis=1) > .3)[0]
    place(img, line, 502 - cols.min(), 802 - rows.min())
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(sys.argv[1])
    print('Wrote', sys.argv[1])
