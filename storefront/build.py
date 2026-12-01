"""Build the storefront: index.html and data.js from template.html, data.json, the price list and the dosage guide.

app.js and site.css are served as they are. Commit what this writes; CI rebuilds and compares.
"""
from pathlib import Path
import hashlib, json, re
import guide, pricelist

ROOT = Path(__file__).resolve().parent
# The photograph a pathway opens with, where one of its compounds stands on a different stone or in a different vessel.
LEAD = {'metabolic': 'tirzepatide', 'growth-factors': 'cjc-1295-no-dac-plus-ipamorelin', 'neuro': 'semax', 'cellular-energy': 'mots-c'}
NASAL = ('Supplied as a ready solution in a sealed spray bottle. Store refrigerated (2–8 °C), upright and protected from '
         'light; keep the cap on between uses and do not freeze.')
# Pens and sprays ship ready to use, and the storefront carries compounds only, with no prices.
NEVER = re.compile(r'\bvials?\b|lyophili|reconstitut|once mixed|freeze-dried|\bdevices?\b|red.light|\bRp\b|price_idr', re.I)


def presentation(content):
    """What the client receives, as the storefront names it: data.json's 'Vial + pen' is a Pen."""
    return 'Pen' if content == 'Vial + pen' else content


def handling(product, facts):
    """How to keep it: the guide's storage line, without mixing (dosage-guide/README.md: pens ship ready to use)."""
    if product['variants'][0]['content'] == 'Nasal spray': return NASAL
    keep = facts['storage'].replace('Fridge, 2–8 °C, once mixed.', 'Fridge, 2–8 °C.').replace('Fridge once mixed.', 'Fridge, 2–8 °C.')
    return f'Supplied as a ready solution in a sealed pen. {keep} Do not shake.'


def compound(p, f):
    contents = {presentation(v['content']) for v in p['variants']}
    if len(contents) != 1: raise SystemExit(f'{p["slug"]}: mixed presentations')
    out = {'slug': p['slug'], 'name': p['name'], 'path': p['pathway'], 'cls': f['cls'], 'what': f['what'].replace('in one vial', 'in one pen'),
           'evidence': f['evidence'], 'note': f['evidence_note'], 'cautions': f['cautions'], 'half': f['half_life'],
           'route': f['route'], 'handling': handling(p, f), 'as': contents.pop(), 'syn': p.get('synonyms') or [],
           'lots': [[v['sku'], v['dose']] for v in p['variants']]}
    m = NEVER.search(json.dumps(out, ensure_ascii=False))
    if m: raise SystemExit(f'{p["slug"]} says "{m[0]}"')
    return out


def site():
    source = json.loads((ROOT / 'data.json').read_text())
    # The three devices stay in data.json for other tools.
    data = {**source, 'products': [p for p in source['products'] if p['kind'] == 'peptide'],
            'pathways': [w for w in source['pathways'] if w['kind'] == 'peptide']}
    pricelist.check(data)
    facts = guide.facts_for(data)
    compounds = [compound(p, facts[p['slug']]) for p in data['products']]
    skus = [s for c in compounds for s, _ in c['lots']]
    if len(skus) != len(set(skus)): raise SystemExit('two lots share a SKU')
    addresses = [c['slug'] for c in compounds] + [w['slug'] for w in data['pathways']]
    if len(addresses) != len(set(addresses)): raise SystemExit('a pathway and a compound share an address')
    for w, lead in LEAD.items():
        if not any(c['slug'] == lead and c['path'] == w for c in compounds): raise SystemExit(f'LEAD: {lead} is not in {w}')
    for c in compounds:
        for photo in (f'assets/stone-{c["slug"]}.webp', f'assets/stone-{c["slug"]}-640.webp'):
            if not (ROOT / photo).is_file(): raise SystemExit(f'{photo} is missing (run card_photos.py for the 640px copy)')
    return {'whatsapp': data['whatsapp'], 'compounds': compounds,
            'pathways': [{'slug': w['slug'], 'name': w['name'], 'summary': w['summary'], 'lead': LEAD.get(w['slug'])} for w in data['pathways']]}


def write(path, text):
    """Rewrite only on change: this folder may sync through iCloud, which keeps conflict copies of churned files."""
    if not path.exists() or path.read_text() != text: path.write_text(text)


if __name__ == '__main__':
    out = site()
    write(ROOT / 'data.js', 'window.AXIOM=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c') + ';\n')
    page = (ROOT / 'template.html').read_text()
    for name in ('site.css', 'data.js', 'app.js'):
        if page.count(f'"{name}"') != 1: raise SystemExit(f'template.html must load {name} once')
        page = page.replace(f'"{name}"', f'"{name}?v={hashlib.sha256((ROOT / name).read_bytes()).hexdigest()[:10]}"')
    write(ROOT / 'index.html', page)
    print(f'Built {len(out["compounds"])} compounds, {sum(len(c["lots"]) for c in out["compounds"])} lots, {len(out["pathways"])} pathways.')
