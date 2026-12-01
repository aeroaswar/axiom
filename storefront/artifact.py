"""Stage the built site in artifact/site for the Claude Artifact, which adds its own document skeleton (run build.py first)."""
from pathlib import Path
import json, re, shutil
import package

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'artifact' / 'site'
shutil.rmtree(ROOT / 'artifact', ignore_errors=True)
for path in package.served():
    (OUT / path).parent.mkdir(parents=True, exist_ok=True)
    shutil.copy(ROOT / path, OUT / path)
html = (OUT / 'index.html').read_text()
head = html.split('<head>', 1)[1].split('</head>', 1)[0]
body = html.split('<body>', 1)[1].rsplit('</body>', 1)[0]
head = re.sub(r'<meta charset="utf-8">|<meta name="viewport"[^>]*>|<title>.*?</title>', '', head, flags=re.S)
page = re.sub(r'\?v=[a-z0-9]+', '', '<title>AXIOM Storefront</title>' + head + body)
if '?v=' in page: raise SystemExit('index.html changed shape; update artifact.py')
(OUT / 'index.html').write_text(page)
files = package.served()[1:]
if len(files) > 255: raise SystemExit('more than 255 files: publish in batches')
(ROOT / 'artifact' / 'publish.json').write_text(json.dumps(files, indent=1))
print(f'Staged artifact/site: page and {len(files)} files ({sum(f.stat().st_size for f in OUT.rglob("*") if f.is_file()) / 1e6:.1f} MB).')
