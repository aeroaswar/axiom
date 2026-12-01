"""Make the homepage hero's wide photograph (assets/hero-retatrutide.webp): one limestone scene.

The Retatrutide photograph (stone-retatrutide.webp) stands on the right. To its left the scene is the limestone
photograph (stone-light.webp): its wall, its stepped block, which meets the block under the pen, and its ledge. Both
are photographs; only their light is matched and their join feathered. The pen is never faded or redrawn. Run after
changing either photograph and commit the output. The relabelled .webp is the source, as the PNG master still has
the old quantity on its label.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent
H = 1254
W = 2633
UP = 420
SCALE = 1.45  # brings the limestone block's top level with the block under the pen


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * t * (t * (6 * t - 15) + 10)


def load(name):
    return Image.open(ROOT / 'assets' / name).convert('RGB')


def soft(a, radius):
    """A wide blur of an RGB float array, for matching light."""
    img = Image.fromarray(np.clip(a, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(radius))
    return np.asarray(img).astype(float)


pen = np.asarray(load('stone-retatrutide.webp')).astype(float)
P = pen.shape[1]; X = W - P
light = load('stone-light.webp')
light = light.resize((round(light.width * SCALE), round(light.height * SCALE)), Image.LANCZOS)
light = np.asarray(light).astype(float)
DROP = 26  # the block's back rim meets the rim of the block under the pen
light = np.concatenate([np.repeat(light[:1], DROP, 0), light])[:H]
scene = np.zeros((H, W, 3)); scene[:, :min(W, light.shape[1])] = light[:, :W]
scene[:, light.shape[1]:] = light[:, -1:]

# Match the light at the join: the pen photograph's left edge takes the limestone scene's tone there, row by row,
# and eases back to its own within 520px.
def tone(a, x0, x1):
    rows = a[:, x0:x1].mean(1)
    k = np.hanning(161); k /= k.sum()
    return np.stack([np.convolve(np.pad(rows[:, c], 80, mode='edge'), k, 'valid') for c in range(3)], 1)

gain = (tone(scene, X - 20, X + 60) / tone(pen, 2, 40)).clip(0.75, 1.5)
yy, xx = np.mgrid[0:H, 0:P]
gain[470:] = gain[430:470].mean(0)
fall = ((1 - smooth(xx / 520.)) * (1 - smooth((yy - 470) / 70.)))[..., None]
lit = pen * (1 + (gain[:, None, :] - 1) * fall)
# The stone under the pen takes the other photograph's warmth (both measured on sunlit stone).
def hue(a):
    m = np.median(a.reshape(-1, 3), 0)
    return m / m.mean()

warm = hue(scene[1080:1200, 760:1250]) / hue(pen[600:760, 170:330])
stone = smooth((yy - 500) / 60.)[..., None]
lit = lit * (1 + (warm - 1) * 0.85 * stone)

# The join: on the wall, in the strip before the pen begins; on the stone, along the pen block's own corner; below,
# the ledge stands in front of that block as far as the rock the pen rests on.
def curve(points):
    ys, xs_ = zip(*points)
    return np.interp(np.arange(H), ys, xs_)[:, None]

corner = curve([(0, 42), (375, 42), (450, 112), (520, 134), (900, 146), (H, 150)])
half = curve([(0, 40), (375, 40), (455, 34), (520, 10), (H, 8)])
corner = corner + 2.5 * np.sin(yy / 9.) * smooth((yy - 520) / 40.) + 2 * np.sin(yy / 23.) * smooth((yy - 520) / 40.)
mask = smooth((xx - (corner - half)) / (2 * half))
rock = curve([(0, 356), (930, 356), (950, 338), (1000, 306), (1050, 292), (1150, 280), (H, 272)])
ledge = 1036 + (xx - 140) * 0.05 + 4 * np.sin(xx / 13.) + 2.5 * np.sin(xx / 5.)
front = smooth((yy - ledge + 5) / 10.) * (1 - smooth((xx - rock + 10) / 18.))
mask = mask * (1 - front)
body = (yy < 345 + (xx - 85) * 0.66) & (xx >= 80)
body = np.asarray(Image.fromarray((body * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(5))) / 255.
mask = np.clip(np.maximum(mask, body), 0, 1)[..., None]
# Where they touch: the block darkens into the ledge, and the rock's shadow falls on the ledge beside it.
near_rock = np.exp(-np.clip(rock - 10 - xx, 0, None) / 60.) * smooth((yy - 1000) / 120.)
near_block = np.exp(-np.abs(yy - ledge) / 22.) * (xx > 100) * smooth((xx - 100) / 60.)
shade = (1 - 0.42 * near_rock * front - 0.30 * near_block)[..., None]
join = np.exp(-np.abs(xx - corner) / 16.) * smooth((yy - 530) / 40.) * (1 - front)
shade = shade * (1 - 0.16 * join)[..., None]
keep = 1 - body[..., None]
scene[:, X:] = (lit * mask + scene[:, X:] * (1 - mask)) * (shade * keep + (1 - keep))

# More wall above, so narrow screens can show the whole scene under the headline (wide screens crop it). It eases to
# the hero's limestone, and the photographs' dark top edge is lifted to meet it.
def rows_soft(line, size=701):
    k = np.hanning(size); k /= k.sum()
    return np.stack([np.convolve(np.pad(line[:, c], size // 2, mode='edge'), k, 'valid') for c in range(3)], 1)

LIMESTONE = np.array([0xe5, 0xdc, 0xd1], float)
lift = (0.5 * (1 - smooth(np.arange(H) / 440.)))[:, None, None]
barrel = (yy > 203 + (xx - 178) * 0.667) & (yy > 205) & (yy < 348 + (xx - 85) * 0.663) & (xx >= 84)
barrel = np.asarray(Image.fromarray((barrel * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(3))) / 255.
keep_pen = np.zeros((H, W, 1)); keep_pen[:, X:] = barrel[..., None]
scene += (LIMESTONE - scene) * lift * (1 - keep_pen)
line = rows_soft(scene[:10].mean(0))
up = smooth((UP - 40 - np.arange(UP)) / (UP - 60.))[:, None, None]
sky = line[None] * (1 - up) + LIMESTONE * up
near = smooth((np.arange(UP) - (UP - 70)) / 70.)[:, None, None]
sky = sky * (1 - near) + scene[0][None] * near
scene = np.concatenate([sky, scene])
scene += np.random.default_rng(1).normal(0, 1.0, (H + UP, W, 1))
Image.fromarray(np.clip(scene, 0, 255).round().astype('uint8')).save(ROOT / 'assets/hero-retatrutide.webp', 'WEBP', quality=90, method=6)
print(f'assets/hero-retatrutide.webp: {W}x{H + UP}')
