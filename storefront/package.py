"""AXIOM-storefront.html (one file, photographs inside) and AXIOM-storefront.zip (the deployable site). Run build.py first."""
from pathlib import Path
import base64, json, re, zipfile

ROOT = Path(__file__).resolve().parent
MIME = {'webp': 'image/webp', 'woff2': 'font/woff2', 'svg': 'image/svg+xml', 'png': 'image/png'}
site = json.loads((ROOT / 'data.js').read_text()[len('window.AXIOM='):].rstrip().rstrip(';'))
FONT = re.search(r'assets/font-\w+\.woff2', (ROOT / 'site.css').read_text())[0]
SCENES = ['assets/hero-retatrutide.webp', 'assets/stone-light.webp']
PHOTOS = [f'assets/stone-{c["slug"]}.webp' for c in site['compounds']]
ICONS = ['assets/icon.svg', 'assets/icon-32.png', 'assets/apple-touch-icon.png', 'assets/icon-512.png']


def uri(path):
    return f'data:{MIME[path.rsplit(".", 1)[1]]};base64,' + base64.b64encode((ROOT / path).read_bytes()).decode()


def served():
    """Every file the site needs, as it is published."""
    return ['index.html', 'site.css', 'data.js', 'app.js', FONT, *SCENES, *PHOTOS, *[p.replace('.webp', '-640.webp') for p in PHOTOS], *ICONS, 'site.webmanifest']


def script(code):
    return '<script>' + code.replace('</script', '<\\/script') + '</script>'


if __name__ == '__main__':
    html = re.sub(r'<link rel="preload"[^>]*>', '', (ROOT / 'index.html').read_text())
    html = re.sub(r'<link rel="manifest"[^>]*>', '', html)  # one file has nowhere to put a manifest
    html = re.sub(r'href="(assets/(?:icon|apple-touch-icon)[^"]*)"', lambda m: 'href="' + uri(m[1]) + '"', html)
    css = (ROOT / 'site.css').read_text().replace(FONT, uri(FONT))
    html = re.sub(r'<link rel="stylesheet" href="site\.css[^"]*">', lambda m: '<style>' + css + '</style>', html)
    inside = 'window.AXIOM_ASSETS=' + json.dumps({p: uri(p) for p in SCENES + PHOTOS}, separators=(',', ':')) + ';'
    for name in ('data.js', 'app.js'):
        code = (ROOT / name).read_text()
        html = re.sub(rf'<script src="{re.escape(name)}[^"]*"></script>', lambda m: (script(inside) if name == 'app.js' else '') + script(code), html)
    if re.search(r'(?:src|href)="(?:assets/|site\.css|app\.js|data\.js)', html): raise SystemExit('the standalone file still loads another file')
    (ROOT / 'AXIOM-storefront.html').write_text(html)
    with zipfile.ZipFile(ROOT / 'AXIOM-storefront.zip', 'w', zipfile.ZIP_DEFLATED) as z:
        for path in served() + ['serve.py']: z.write(ROOT / path, 'axiom-storefront/' + path)
    print(f'Packaged the ZIP ({len(served())} files) and the standalone HTML ({len(html) / 1e6:.1f} MB).')
