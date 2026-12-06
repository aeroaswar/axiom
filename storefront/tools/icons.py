"""The site icon: the AXIOM logo mark, the notched X, in bone on onyx, as the guide's home-screen icon is.

The four arms come from the logo asset itself (business-proposal/assets/logo/axiom-x-symbol-bronze.svg, the
297 x 243 grid), never redrawn; only the colour changes, to the icon colourway in DESIGN.md. Writes
assets/icon.svg (browser tab), assets/icon-32.png (tab fallback), assets/apple-touch-icon.png (180 px) and
assets/icon-512.png (the web manifest, which Add to Dock and home screens read). Run after the logo mark
changes and commit the output. Needs Pillow."""
from pathlib import Path
import re
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
MARK = ROOT.parent / 'business-proposal' / 'assets' / 'logo' / 'axiom-x-symbol-bronze.svg'
ONYX, BONE = '#070605', '#F2EDE5'
svg_src = MARK.read_text()
GRID = [float(v) for v in re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg_src).groups()]
ARMS = [list(zip(n[0::2], n[1::2])) for n in
        ([float(v) for v in re.findall(r'-?[\d.]+', part)] for part in re.search(r' d="([^"]*)"', svg_src)[1].split('M')[1:])]
if len(ARMS) != 4: raise SystemExit(f'expected the four arms of the X, found {len(ARMS)}')


def placed(size, share):
    """The arms scaled so the X is `share` of the tile's width, centred."""
    k = size * share / GRID[0]
    return [[(size / 2 + (x - GRID[0] / 2) * k, size / 2 + (y - GRID[1] / 2) * k) for x, y in arm] for arm in ARMS]


def png(size, share, radius, name):
    s = 8  # drawn large, then reduced, for clean edges
    big = Image.new('RGBA', (size * s, size * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    d.rounded_rectangle((0, 0, size * s - 1, size * s - 1), radius * s, fill=ONYX)
    for arm in placed(size * s, share): d.polygon(arm, fill=BONE)
    big.resize((size, size), Image.LANCZOS).save(ROOT / 'assets' / name, optimize=True)


def svg(share):
    d = ''.join('M' + ' '.join(f'{x:g} {y:g}' for x, y in ((round(x, 2), round(y, 2)) for x, y in arm)) + 'Z'
                for arm in placed(100, share))
    (ROOT / 'assets' / 'icon.svg').write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="{ONYX}"/>'
        f'<path fill="{BONE}" d="{d}"/></svg>\n')


if __name__ == '__main__':
    svg(.64)                                   # a tab icon is small, so the X fills a little more of it
    png(32, .64, 7, 'icon-32.png')
    png(180, .58, 0, 'apple-touch-icon.png')   # the guide's proportion; the system rounds the corners
    png(512, .58, 0, 'icon-512.png')
    print('Wrote icon.svg, icon-32.png, apple-touch-icon.png, icon-512.png from', MARK.name)
