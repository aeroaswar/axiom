"""Hold the catalogue to the price list: the same compounds, lots, prices and categories, or the build stops.

The price list is business-proposal/axiom-pricelist-print.html, the source of the printed PDF. The storefront shows
no prices, but data.json keeps them for the invoice, so they are compared too.
"""
import re
from html import unescape
from pathlib import Path

LIST = Path(__file__).resolve().parent.parent / 'business-proposal' / 'axiom-pricelist-print.html'
# Price list category -> storefront pathway, in the list's order.
CATEGORIES = {
    'GLP-1s & Weight Loss': 'metabolic', 'GH Secretagogues': 'growth-factors', 'Healing & Repair': 'tissue-repair',
    'Brain Health & Nootropics': 'neuro', 'Energy & Endurance': 'cellular-energy', 'Immunity': 'immune',
    'Sexual Health': 'reproductive', 'Longevity & Cellular Repair': 'longevity', 'Peptide Bioregulators': 'bioregulators',
}


def read():
    """{(compound, lot): (price, pathway)} for every row of the price list."""
    rows = {}
    for section in re.findall(r'<section class="cat">(.*?)</section>', LIST.read_text(), re.S):
        name = unescape(re.search(r'<h3>(.*?)</h3>', section)[1])
        if name not in CATEGORIES: raise SystemExit(f'pricelist.py: the price list has a new category, {name}')
        for compound, lot, price in re.findall(r'<tr><td class="c">(.*?)</td><td class="q">(.*?)</td><td class="p">Rp ([\d.]+)</td></tr>', section):
            key = (unescape(compound), unescape(lot))
            if key in rows: raise SystemExit(f'pricelist.py: the price list repeats {" ".join(key)}')
            rows[key] = (int(price.replace('.', '')), CATEGORIES[name])
    if not rows or LIST.read_text().count('<td class="c">') != len(rows):
        raise SystemExit(f'{LIST.name} changed shape; update pricelist.py')
    return rows


def check(data):
    listed = read()
    site = {(p['name'], v['dose']): (v['price_idr'], p['pathway']) for p in data['products'] for v in p['variants']}
    if sum(len(p['variants']) for p in data['products']) != len(site): raise SystemExit('data.json repeats a lot')
    problems = [f'on the price list, not in data.json: {" ".join(k)}' for k in listed if k not in site]
    problems += [f'in data.json, not on the price list: {" ".join(k)}' for k in site if k not in listed]
    problems += [f'{" ".join(k)}: price list {listed[k]}, data.json {site[k]}' for k in listed if k in site and site[k] != listed[k]]
    if problems: raise SystemExit('The catalogue does not follow the price list:\n' + '\n'.join(problems))
