"""One type scale for the whole storefront (design.md): pixel font sizes snap to it, in rem so the browser's text size
setting scales them, and the light weight becomes regular. build.py applies it to the generated base.css and checks
that the source sheets already follow it. Display sizes (over 46px, clamp(), vw) are set by hand in the sheets.
"""
import re

SCALE = [(12.6, '.75rem'), (14.9, '.875rem'), (17.9, '1rem'), (21.9, '1.25rem'), (26.9, '1.5rem'), (34.9, '2rem'), (46.9, '2.75rem')]
SIZE = re.compile(r'(font-size:\s*)(\d+(?:\.\d+)?)px')


def step(px):
    for top, rem in SCALE:
        if px <= top: return rem
    return None


def snap(css):
    def size(m):
        px = float(m[2]); rem = None if px == 0 else step(px)
        return m[1] + rem if rem else m[0]
    css = SIZE.sub(size, css)
    css = re.sub(r'(font-size:clamp\()(\d+(?:\.\d+)?)px', lambda m: f'{m[1]}{round(float(m[2]) / 16, 4):g}rem', css)
    css = re.sub(r'(font-size:clamp\([^;}]*?,)(\d+(?:\.\d+)?)px\)', lambda m: f'{m[1]}{round(float(m[2]) / 16, 4):g}rem)', css)
    return re.sub(r'(font-weight:\s*)(?:100|200|300|light)\b', r'\g<1>400', css)


def off_scale(css):
    return [m[0] for m in SIZE.finditer(css) if float(m[2]) and step(float(m[2]))]
