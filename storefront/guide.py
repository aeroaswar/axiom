"""The compound guide's facts, read from ../dosage-guide/compounds.js at build time. The storefront uses only the
class line, storage and evidence status (build.py); the summaries, cautions, half-life and route address a person
using the compound and stay in the guide.

Doses, cadence, timing and protocols stay in the dosage guide. The storefront is Research Use Only and says on every
compound page that it gives no dosing or usage guidance, so none of those fields are read here.
"""
import json, re
from pathlib import Path

GUIDE = Path(__file__).resolve().parent.parent / 'dosage-guide' / 'compounds.js'

# Storefront slug -> guide slug, where they differ.
ALIASES = {
    'cjc-1295-no-dac-plus-ipamorelin': 'cjc-ipamorelin',
    'cjc-1295-with-dac': 'cjc-1295-dac',
    'hgh-191aa-somatropin': 'hgh-191aa',
    'ipamorelin-plus-tesamorelin': 'ipamorelin-tesamorelin',
    'bpc-157-plus-tb-500-wolverine': 'wolverine',
    'klow-bpc-plus-tb-plus-ghk-plus-kpv': 'klow',
    'klow-c-klow-plus-cartalax': 'klow-c',
    'selank-plus-semax': 'selank-semax',
    'vip-vasoactive-intestinal-peptide': 'vip',
    'l-carnitine-injectable': 'l-carnitine',
    'lc216-lipo-b-injectable': 'lipo-b',
    'lc526-fat-blaster-injectable': 'fat-blaster',
    'slu-pp-332-injectable': 'slu-pp-332',
    'melanotan-ii': 'melanotan-2',
    'oxytocin-acetate': 'oxytocin',
    'tri-heal-bpc-plus-tb-plus-kpv': 'tri-heal',
    'ssm-ss-31-plus-mots-c': 'ssm',
}

# Guide summaries that state how often to inject (Semaglutide, Cagrilintide, Retatrutide, Tirzepatide, CJC-1295 with DAC, Tesamorelin). The storefront gives no usage guidance, so these read without it.
SUMMARIES = {
    # Not an interval: the guide's 'The research below' has nothing below it on a product page.
    'adamax-1032-da': 'A different blend from plain Adamax, named by its molecular weight: 1032 Da. Same family, a modified Semax built to last longer. The research is for the Adamax family, not this blend on its own.',
    'cagrilintide': "A long-acting copy of amylin, the hormone that tells you you've had enough. It's usually studied alongside a GLP-1 rather than on its own.",
    'retatrutide': "Aimed at three appetite and metabolism switches instead of two. It's the newest of this family and, so far, the strongest in trials.",
    'tirzepatide': 'Copies two gut hormones. It slows how fast your stomach empties and turns down appetite, so you eat less without white-knuckling it.',
    'cjc-1295-dac': 'The long-acting version of CJC-1295. The DAC part makes it stick to a blood protein so it lasts days instead of minutes.',
    'semaglutide': "Copies one gut hormone, GLP-1. It slows your stomach and turns down appetite. It's the drug that started the current wave of weight-loss medicines.",
    'tesamorelin': "Raises your own growth hormone. It's the one with real approval behind it, specifically for shifting deep belly fat.",
}
USAGE = re.compile(r'going up too fast|slow down instead', re.I)
POINTS_AT_DOSES = re.compile(r'\b(?:doses?|numbers)\b[^.]*\b(?:below|shown)\b', re.I)
DOSING = re.compile(r'\bweekly\b|\bdaily\b|\bnightly\b|\bonce a\b|\btwice\b|\ba day\b|\bper week\b|\binject it\b', re.I)


def load():
    """Guide entries by guide slug, keeping only the fields the storefront shows."""
    source = GUIDE.read_text()
    entries = [json.loads(line.strip().rstrip(',')) for line in source.splitlines() if line.startswith('  {"slug"')]
    labels = dict(re.findall(r'^\s*(\w+):\s*\{\s*label:\s*"([^"]+)"', source, re.M))
    if not entries or any(e['evidence'] not in labels for e in entries):
        raise SystemExit(f'{GUIDE}: the compound list or evidence labels changed shape; update guide.py')
    out = {}
    for e in entries:
        what = SUMMARIES.get(e['slug'], e['what'])
        if DOSING.search(what): raise SystemExit(f'guide.py: the {e["slug"]} summary states a dosing interval; add it to SUMMARIES')
        # The guide's notes can point at its dose table ("The doses below are the label's"); the storefront has none.
        note = ' '.join(s for s in re.split(r'(?<=\.)\s+', e['evidenceNote']) if not POINTS_AT_DOSES.search(s))
        # A caution that coaches the dose up ("Going up too fast ... slow down") is usage guidance: that sentence goes.
        cautions = [' '.join(s for s in re.split(r'(?<=\.)\s+', c) if not USAGE.search(s)) for c in e['cautions']]
        cautions = [c for c in cautions if c]
        for text in [note, *cautions]:
            if POINTS_AT_DOSES.search(text): raise SystemExit(f'guide.py: {e["slug"]} still points at a dose: {text}')
        out[e['slug']] = {'what': what, 'cls': e['cls'], 'half_life': e['halfLife'], 'route': e['route'],
                          'storage': e['storage'], 'evidence': labels[e['evidence']], 'evidence_note': note,
                          'cautions': cautions}
    return out


def facts_for(data):
    """Guide facts by storefront slug, for every research compound. A compound without a guide entry stops the build."""
    guide = load()
    facts, missing = {}, []
    for p in data['products']:
        if p['kind'] != 'peptide': continue
        entry = guide.get(ALIASES.get(p['slug'], p['slug']))
        if entry: facts[p['slug']] = entry
        else: missing.append(p['slug'])
    if missing: raise SystemExit('No dosage-guide entry for: ' + ', '.join(missing) + '. Add it to the guide or to ALIASES in guide.py.')
    return facts
