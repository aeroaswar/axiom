"""The order form page: every product with its sizes as buttons, the client's details and one WhatsApp message.

The web counterpart of business-proposal/order-form (the fillable PDF): the same details, lines and research-use
confirmation, but the client taps sizes instead of typing them. The rows come from data.json, so a new lot appears
here by itself. design.js keeps the quantities and writes the message.
"""
from html import escape
from showcase import ARROW, WA_ICON, order_subject


def size_button(product, variant):
    line = escape(order_subject(product, variant))
    return (f'<div class="of-size" data-sku="{variant["sku"]}" data-line="{line}" data-kind="{product["kind"]}">'
            f'<button type="button" class="of-step" data-step="-1" aria-label="One fewer {line}" hidden>−</button>'
            f'<button type="button" class="of-pick" aria-pressed="false" aria-label="{line}"><span>{escape(variant["dose"])}</span><b class="of-n" hidden></b></button>'
            f'<button type="button" class="of-step" data-step="1" aria-label="One more {line}" hidden>+</button></div>')


def row(product):
    words = ' '.join([product['name'], *product.get('synonyms', []), product.get('cls') or '']).lower()
    # A pen is the usual presentation; only a different one needs saying.
    content = product['variants'][0]['content']
    note = '' if content in ('Vial + pen', 'Device') else f'<span class="of-note">{escape(content)}</span>'
    return (f'<li class="of-row" data-find="{escape(words)}"><h3 class="of-name">{escape(product["name"])}{note}</h3>'
            f'<div class="of-sizes" role="group" aria-label="{escape(product["name"])}">{"".join(size_button(product, v) for v in product["variants"])}</div></li>')


def group(pathway, products):
    return (f'<section class="of-group" data-group="{pathway["slug"]}"><h2>{escape(pathway["name"])}</h2>'
            f'<ul>{"".join(row(p) for p in products)}</ul></section>')


def field(name, label, hint='', kind='text', complete='', area=False, required=False):
    attrs = (f'id="of-{name}" name="{name}"' + (f' autocomplete="{complete}"' if complete else '') + (' required aria-describedby="of-err-' + name + '"' if required else ''))
    control = f'<textarea {attrs} rows="2" maxlength="400"></textarea>' if area else f'<input type="{kind}" {attrs} maxlength="120">'
    error = f'<p class="of-err" id="of-err-{name}" hidden></p>' if required else ''
    return f'<div class="of-field"><label for="of-{name}">{label}{f" <i>{hint}</i>" if hint else ""}</label>{control}{error}</div>'


def page(data):
    groups = [(w, [p for p in data['products'] if p['pathway'] == w['slug']]) for w in data['pathways']]
    groups = [(w, ps) for w, ps in groups if ps]
    placed = sum(len(ps) for _, ps in groups)
    if placed != len(data['products']): raise SystemExit(f'Order form: {len(data["products"]) - placed} product(s) have no listed pathway.')
    skus = [v['sku'] for p in data['products'] for v in p['variants']]
    if len(skus) != len(set(skus)): raise SystemExit('Order form: two lots share a SKU.')
    label = lambda w: 'Devices' if w['kind'] == 'device' else w['name']
    chips = '<button type="button" class="chip on" data-of-filter="" aria-pressed="true">All</button>' + ''.join(
        f'<button type="button" class="chip" data-of-filter="{w["slug"]}" aria-pressed="false">{escape(label(w))}</button>' for w, _ in groups)
    lists = ''.join(group({**w, 'name': label(w)}, ps) for w, ps in groups)
    return f'''<section class="page-hero"><div class="wrap"><div class="crumbs"><span><a href="#/">Home</a></span><span>Order form</span></div><span class="kicker">Order</span><h1 style="margin-top:14px">Order form</h1><p class="lead">Tap what you want, set how many, and send it to AXIOM on WhatsApp. AXIOM confirms the total in the chat.</p></div></section><section class="band of" style="border-top:none"><div class="wrap of-grid">
<div class="of-list"><div class="of-tools"><label class="search" for="of-q"><svg class="ic-sv" aria-hidden="true"><use href="#i-search"></use></svg><input id="of-q" type="search" placeholder="Find a compound" aria-label="Find a compound" autocomplete="off"></label><div class="of-filters" role="group" aria-label="Pathway">{chips}</div></div>
{lists}<p class="of-none" hidden>Nothing matches that. <button type="button" class="tlink" data-of-reset>Show everything</button></p></div>
<form class="of-order" id="your-order" aria-label="Your order" novalidate data-whatsapp="{data["whatsapp"]}"><div class="of-head"><h2>Your order</h2><button type="button" class="of-clear" data-of-clear hidden>Clear</button></div>
<p class="of-empty">Nothing chosen yet. Tap a size to add it.</p><ul class="of-lines" aria-label="Chosen"></ul><p class="of-err" id="of-err-lines" role="alert" hidden></p>
<h2 class="of-sub">Your details</h2><div class="of-pair">{field('name', 'Name', complete='name', required=True)}{field('phone', 'Phone', 'optional', 'tel', 'tel')}</div>{field('address', 'Address', complete='street-address', area=True)}{field('notes', 'Notes', 'delivery, courier, timing', area=True)}
<div class="of-foot"><div class="of-confirm"><input type="checkbox" id="of-ruo" name="ruo" aria-describedby="of-err-ruo"><label for="of-ruo">I confirm this order is for research use only.</label></div><p class="of-err" id="of-err-ruo" hidden></p>
<button type="submit" class="btn btn-solid of-send">{WA_ICON} Send on WhatsApp</button><p class="of-status" role="status"></p><button type="button" class="tlink of-copy" data-of-copy>Copy the order instead {ARROW}</button><p class="note of-help">Your details are only used to write the WhatsApp message. They are not saved here.</p></div></form>
</div></section>'''
