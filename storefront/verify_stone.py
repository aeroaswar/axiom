"""Every compound has its own stone photograph, large and small, and none is waiting for correction."""
import hashlib, json
from pathlib import Path
from PIL import Image
import package

ROOT = Path(__file__).resolve().parent
errors, seen = [], {}
for path in package.PHOTOS:
    for p, least in ((path, 1000), (path.replace('.webp', '-640.webp'), 640)):
        if not (ROOT / p).is_file(): errors.append(f'{p}: missing'); continue
        with Image.open(ROOT / p) as photo:
            if photo.width != photo.height or photo.width < least: errors.append(f'{p}: expected a square of at least {least}px')
    digest = hashlib.sha256((ROOT / path).read_bytes()).hexdigest()
    if digest in seen: errors.append(f'{path} is the same file as {seen[digest]}')
    seen[digest] = path
rejected = json.loads((ROOT / 'stone-quality.json').read_text())['rejected']
if rejected: errors.append('Images still need correction: ' + ', '.join(rejected))
if errors: raise SystemExit('\n'.join(errors))
print(f'PASS: {len(package.PHOTOS)} compounds have their own stone photograph.')
