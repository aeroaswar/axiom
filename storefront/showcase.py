"""Turn the supplied storefront into a showcase: what AXIOM carries and the compound guide, ordered on WhatsApp.

The reference demo is a shop (basket, plans, quotes, accounts, certificates, a price list and rupiah prices). AXIOM
now shows its catalogue without prices and takes orders in a WhatsApp chat, so build.py runs every page template
and the extracted app through this module. Each edit names the text it expects and stops the build when that text
is missing, so a change to the reference cannot quietly leave a basket button or a price behind.
"""
import re
from urllib.parse import quote

# Routes the showcase no longer has. Any template still linking to one fails the build (see check_links).
REMOVED_ROUTES = ['coas', 'how-to-read-a-coa', 'price-list', 'request', 'sign-in', 'account', 'console',
                  'process', 'terms', 'privacy', 'legal', 'merch']
REMOVED_PAGES = {'coas', 'howto', 'pricelist', 'request', 'signin', 'process', 'terms', 'privacy', 'legal',
                 # captured generic templates no route reaches
                 'product-peptide', 'compound-page', 'compounds-metabolic'}

ARROW = '<svg class="ic-sv ar" aria-hidden="true"><use href="#i-arrow"></use></svg>'
WA_ICON = '<svg class="ic-sv" aria-hidden="true"><use href="#i-wa"></use></svg>'


def must(text, old, new, count=None, where=''):
    """Replace old with new, insisting old is there (exactly count times when given)."""
    n = text.count(old)
    if n == 0 or (count is not None and n != count):
        raise SystemExit(f'Showcase edit not found{" in " + where if where else ""} ({n}x): {old[:90]}')
    return text.replace(old, new)


def must_sub(pattern, repl, text, where='', flags=re.S):
    out, n = re.subn(pattern, repl, text, flags=flags)
    if not n: raise SystemExit(f'Showcase pattern not found{" in " + where if where else ""}: {pattern[:90]}')
    return out


# ---------- ordering ----------
FORM_HELP = 'Opens the order form with this size added. You send the order on WhatsApp.'


# Devices stay in data.json for other tools; the storefront carries compounds only.
NOT_CARRIED = re.compile(r'\bdevices\b|red.light|leg compression|therapy (?:device|hardware)', re.I)


def catalogue(data):
    """The products and pathways the storefront carries: research compounds."""
    return {**data, 'products': [p for p in data['products'] if p['kind'] == 'peptide'],
            'pathways': [w for w in data['pathways'] if w['kind'] == 'peptide']}


def drop_devices(pages, source):
    """Remove the device pages, cards, search suggestions and links, and the sentences that name devices."""
    devices = [p for p in source['products'] if p['kind'] != 'peptide']
    for p in devices:
        if pages.pop('product-' + p['slug'], None) is None: raise SystemExit(f'No template for {p["slug"]}')
        pages.pop('compound-' + p['slug'], None)
        pages['products'] = must(pages['products'], f'<option value="{p["name"]}"></option>', '', 1, 'products')
    slugs = '|'.join(re.escape(p['slug']) for p in devices)
    for key in pages:
        pages[key] = re.sub(rf'<article\b[^>]*data-compound="(?:{slugs})".*?</article>', '', pages[key], flags=re.S)
    s = pages['products']
    s = must(s, '<a class="chip" href="#/products?kind=device">Devices</a>', '', 1, 'products')
    pages['products'] = must(s, 'Research compounds and therapy devices.', 'Research compounds.', 1, 'products')
    pages['compounds'] = must_sub(r'<section class="band"><div class="wrap"><span class="kicker">Therapy</span>.*?</section>', '', pages['compounds'], 'compounds')
    pages['contact'] = must(pages['contact'], 'clinical red-light therapy, ', '', 1, 'contact')
    s = must_sub(r'<div class="stmt"><span class="idx mono-n">05</span><div><h3>Clinical-grade devices</h3>.*?</div></div>', '', pages['standard'], 'standard')
    pages['standard'] = must(s, 'One team answers handling and device questions', 'One team answers handling questions', 1, 'standard')
    s = must(pages['faq'], '</span>Which products are consumer products?', '</span>Are any products consumer products?', 1, 'faq')
    pages['faq'] = must(s, '<p class="ans">Therapy devices are ordinary consumer products. Peptides are', '<p class="ans">No. Peptides are', 1, 'faq')


def count_lots(pages, data):
    """The compound guide's counts come from the catalogue, so they follow the price list."""
    compounds, lots = len(data['products']), sum(len(p['variants']) for p in data['products'])
    s = must_sub(r'\d+ compounds · \d+ lots', f'{compounds} compounds · {lots} lots', pages['compounds'], 'compounds')
    for label, n in [('Compounds', compounds), ('Lots', lots), ('Research pathways', len(data['pathways']))]:
        s = must_sub(rf'(<dt>{label}</dt><dd>)\d+(</dd>)', lambda m: f'{m[1]}{n}{m[2]}', s, 'compounds')
    for w in data['pathways']:
        inside = [p for p in data['products'] if p['pathway'] == w['slug']]
        n = sum(len(p['variants']) for p in inside)
        s = must_sub(rf'(href="#/compounds/{w["slug"]}">(?:(?!</a>).)*<span class="mono-n">)\d+ lots?(</span>)', lambda m: f'{m[1]}{n} lot{"" if n == 1 else "s"}{m[2]}', s, 'compounds ' + w['slug'])
        key = 'pathway-' + w['slug']
        pages[key] = must_sub(r'\d+ compounds · \d+ lots', f'{len(inside)} compounds · {n} lots', pages[key], key)
        for p in inside:
            if f'#/compounds/{w["slug"]}/{p["slug"]}"' not in pages[key]: raise SystemExit(f'{key} does not list {p["name"]}')
    pages['compounds'] = s


def order_subject(product, variant):
    """The words a WhatsApp order names: the compound and its size."""
    return product['name'] + (' ' + variant['dose'] if variant else '')


def order_link(whatsapp, product, variant):
    return f'https://wa.me/{whatsapp}?text=' + quote('Hello AXIOM, I would like to order ' + order_subject(product, variant) + '.')


def presentation(content):
    """What the client receives, as the storefront names it: data.json's 'Vial + pen' is a Pen."""
    return 'Pen' if content == 'Vial + pen' else content


def form_link(variant):
    """The order form with this size added (design.js reads it)."""
    return f'#/order?add={variant["sku"]}'


def order_button(variant):
    return f'<a class="btn btn-solid" data-order href="{form_link(variant)}">{WA_ICON} Order on WhatsApp</a>'


def order_box(product):
    """The product page's order box before app.js takes over: the same markup its draw() produces."""
    variants, first = product['variants'], product['variants'][0]
    label = 'Bottle size' if first['content'] == 'Nasal spray' else 'Pen size'
    sizes = ''.join(f'<button type="button" role="radio" data-sku="{v["sku"]}" aria-checked="{"true" if v is first else "false"}" '
                    f'class="size{" on" if v is first else ""}"><span class="d">{v["dose"]}</span></button>' for v in variants)
    return (f'<form class="buy-form" aria-label="Order"><span class="lab" id="size-label">{label}</span>'
            f'<div class="sizes" role="radiogroup" aria-labelledby="size-label">{sizes}</div>'
            f'<p class="order-note">{presentation(first["content"])}</p>'
            f'<div class="buy-foot">{order_button(first)}</div>'
            f'<p class="note order-help">{FORM_HELP}</p></form>')


# ---------- the app ----------
APP_DRAW = r'''    function draw() {
      var v = p.variants.find(function (x) { return x.sku === st.sku; }) || firstOpen;
      var h = '<span class="lab" id="size-label">' + (v.content === 'Nasal spray' ? 'Bottle size' : 'Pen size') + '</span><div class="sizes" role="radiogroup" aria-labelledby="size-label">' +
        p.variants.map(function (x) { return '<button type="button" role="radio" data-sku="' + x.sku + '" aria-checked="' + (x.sku === v.sku) + '" class="size' + (x.sku === v.sku ? ' on' : '') + '"><span class="d">' + esc(x.dose) + '</span></button>'; }).join('') + '</div>';
      h += '<p class="order-note">' + esc(v.content || '') + '</p>';
      h += '<div class="buy-foot"><a class="btn btn-solid" data-order href="#/order?add=' + v.sku + '">' + icon('wa') + ' Order on WhatsApp</a></div>';
      h += '<p class="note order-help">FORM_HELP</p>';
      form.innerHTML = h;
    }
'''


LIVE = r"""    if (input && !live) {
      var typing;
      input.addEventListener('input', function () {
        clearTimeout(typing);
        typing = setTimeout(function () {
          if (!document.contains(input)) return;
          var next = { kind: q.kind, pathway: q.pathway, saved: q.saved, sort: q.sort, q: input.value.trim() };
          history.replaceState(null, '', '#/products' + query(next));
          window.dispatchEvent(new Event('axiom:hash'));
          productsPage(next);
        }, 160);
      });
    }
    if (live) { cardControls(grid); images(grid); }
"""
EMPTY = r"""none.className = 'empty state';
        none.innerHTML = q.saved && !needle && !q.pathway
          ? '<h2>Nothing saved yet.</h2><p>Tap the bookmark on a product to keep it here.</p><a class="btn btn-solid" href="#/products">Browse the catalogue</a>'
          : needle
            ? '<h2>Nothing matches “' + esc(q.q) + '”' + (q.pathway || q.saved ? ' here' : '') + '.</h2><p>Check the spelling, or search by abbreviation.</p><a class="btn btn-solid" href="#/products' + (q.pathway || q.saved ? query({ q: q.q }) + '">Search all compounds' : '">Show all compounds') + '</a>'
            : '<h2>Nothing here yet.</h2><p>No compound matches these filters.</p><a class="btn btn-solid" href="#/products">Show all compounds</a>';"""


def patch_app(app):
    # Product page: sizes and the WhatsApp order button in place of price, plans, quantity and Add to basket.
    start = app.index("    function draw() {\n      var v = p.variants.find(function (x) { return x.sku === st.sku; }) || firstOpen;")
    end = app.index("    function key() {", start)
    app = app[:start] + APP_DRAW.replace('FORM_HELP', FORM_HELP) + app[end:]
    # Empty catalogue: one sentence and the one action that fills it.
    app = must_sub(r"none\.innerHTML = '<p class=\"lead\">Nothing matches'.*?'</div>';", lambda m: EMPTY, app, 'app empty state')
    # Search as you type: the list is filtered in place and the address keeps the search, so Back returns to it.
    app = must(app, "    var cards = Array.prototype.slice.call(grid.querySelectorAll('.pcard'));\n    var order = cards.slice();",
               "    var live = !!grid.__all;\n    var cards = grid.__all || (grid.__all = Array.prototype.slice.call(grid.querySelectorAll('.pcard')));\n    var order = cards.slice();", 1, 'app live search')
    app = must(app, "      input.value = q.q || ''; input.placeholder", "      if (!live) input.value = q.q || ''; input.placeholder", 1, 'app live search')
    app = must(app, "    if (form) { form.dataset.demo = '1'; form.addEventListener('submit'", "    if (form && !live) { form.dataset.demo = '1'; form.addEventListener('submit'", 1, 'app live search')
    app = must(app, "    if (sel) sel.addEventListener('change', function () { go('#/products'", LIVE + "    if (sel && !live) sel.addEventListener('change', function () { go('#/products'", 1, 'app live search')
    # No suggestion list over the results: they are the suggestions.
    app = must(app, "input.setAttribute('list', 'shop-sugg');", "input.removeAttribute('list');", 1, 'app search list')
    # The product page reads in one go, so it has no tabs.
    app = must(app, "if (!body || body.querySelector('.prod-tabs')) return;", 'if (true) return;', 1, 'app product tabs')
    # The certificate mark on cards and the price list link beside the shop count.
    app = must(app, "if (p && p.coa && p.coa.length && !c.querySelector('.coa-mark'))", "if (false)", 1, 'app card mark')
    app = must(app, " + '<a class=\"tlink pl\" href=\"#/price-list\">Printable price list ' + icon('arrow').replace('ic-sv', 'ic-sv ar') + '</a>'", "", 1, 'app shop count')
    app = must(app, "'Search by name, abbreviation or lot code'", "'Search by name or abbreviation'", 1, 'app search')
    # The demo's language link and the pages that are gone.
    app = must_sub(r"  document\.addEventListener\('click', function \(e\) \{\n    var a = e\.target\.closest\('a\[href=\"#lang\"\]'\);.*?\n  \}\);\n", '', app, 'app lang toast')
    app = must_sub(r"var STATIC = \{[^}]*\};", "var STATIC = { '/': 'home', '/products': 'products', '/compounds': 'compounds', "
                   "'/order': 'order', '/contact': 'contact', '/standard': 'standard', '/faq': 'faq' };", app, 'app routes')
    app = must(app, "    else if ((m = r.path.match(/^\\/coas\\/([a-z0-9-]+)$/))) key = 'coa-' + m[1];\n", '', 1, 'app coa route')
    app = must(app, "    else if (r.path === '/request/sent') key = 'sent';\n", '', 1, 'app sent route')
    app = must(app, "    if (key === 'sent') main.innerHTML = sentPage();\n    else if", "    if", 1, 'app sent render')
    for call in ["    if (key === 'coas') coasPage(r.q);\n", "    if (key.indexOf('coa-') === 0) coaPage();\n",
                 "    if (key === 'request') requestPage();\n", "    if (key === 'signin') signInPage();\n", "    if (key === 'merch') {}\n"]:
        app = must(app, call, '', 1, 'app hydrate')
    app = must_sub(r"    if \(key === 'sent'\) \{.*?\n", '', app, 'app hydrate sent')
    app = must_sub(r"    if \(key === 'pricelist'\) \{.*?\n", '', app, 'app hydrate price list')
    i, j = app.index('  // ---------- certificates ----------'), app.index('  // ---------- go ----------')
    return app[:i] + app[j:]


def client_data(data):
    """The catalogue as the browser sees it: no prices, plans, stock, delivery fees or cut-off times."""
    out = {k: v for k, v in data.items() if k not in ('ppn', 'delivery', 'sla', 'cutoff')}
    out['tiers'] = []
    out['products'] = [{**{k: v for k, v in p.items() if k != 'coa'}, 'cls': p['cls'] and p['cls'].replace('composition per lot CoA', 'composition tested per lot'),
                        'variants': [{**{k: v for k, v in x.items() if k not in ('price_idr', 'available', 'cold')}, 'content': presentation(x['content'])} for x in p['variants']]}
                       for p in data['products']]
    return out


# ---------- the templates ----------
def card(markup, by_slug):
    """A catalogue card without price, plan tag or basket: it states its sizes, and its button opens the product page."""
    slug = re.search(r'data-compound="([^"]+)"', markup)[1]
    variants = by_slug[slug]['variants']
    sizes = f'<span class="pr"><span class="mono-n">{variants[0]["dose"] if len(variants) == 1 else str(len(variants)) + " sizes"}</span></span>'
    markup = markup.replace('<span class="tag">Subscribe &amp; Save</span>', '')
    markup = re.sub(r'<span class="pr"><small>[^<]*</small><span class="mono-n">[^<]*</span></span>', lambda m: sizes, markup)
    markup = re.sub(r'<span class="coa-mark">.*?</span>(?=</div>|<span)', '', markup, flags=re.S)
    markup = re.sub(r'<div class="add"><form\b.*?</form></div>', f'<div class="add"><a class="btn btn-sm" href="#/products/{slug}">View details</a></div>', markup, flags=re.S)
    return markup.replace(' data-priced="1"', '')


def compound_rows(markup, product, where):
    """Compound guide dose rows: no stock column; each lot opens the order form with that size added."""
    markup = must(markup, '<th scope="col">Availability</th>', '', 1, where)
    markup = must(markup, '<span class="sr-only">Add to basket</span>', '<span class="sr-only">Order</span>', 1, where)
    by_dose = {v['dose']: v for v in product['variants']}
    def row(m):
        dose = m[1].replace('<!-- -->', '')
        v = by_dose.get(dose)
        if not v: raise SystemExit(f'{where}: no {dose} lot in data.json')
        return (f'<tr><td class="dose">{m[1]}</td><td>{presentation(v["content"])}</td><td class="n"><a class="tlink" '
                f'href="{form_link(v)}">Order {ARROW}</a></td></tr>')
    markup = must_sub(r'<tr><td class="dose">(.*?)</td><td>(.*?)</td><td><span class="avail[^"]*">.*?</td><td class="n"><form\b.*?</form></td></tr>', row, markup, where)
    return markup.replace('<p class="note" style="margin-top:16px">None available. Request it and be told when it is back.</p>', '')


SENTENCES = [
    ('Supplied lyophilised in a sealed vial with a reusable injection pen', 'Supplied as a pen'),
    (', HPLC/MS verified, with a Certificate of Analysis per lot.', ', HPLC/MS verified per lot.'),
    ('composition per lot CoA', 'composition tested per lot'),
]


def strip_commerce(pages, data):
    whatsapp, by_slug = data['whatsapp'], {p['slug']: p for p in data['products']}
    for key in list(pages):
        if key in REMOVED_PAGES or key.startswith('coa-'): del pages[key]
    for key, markup in pages.items():
        markup = re.sub(r'<article\b[^>]*class="pcard[^"]*".*?</article>', lambda m: card(m[0], by_slug), markup, flags=re.S)
        for old, new in SENTENCES: markup = markup.replace(old, new)
        # AXIOM presents a catalogue, not a shop: breadcrumbs, headings, links and structured data say so.
        markup = re.sub(r'>Shop(?=<)', '>Catalogue', markup).replace('"name":"Shop"', '"name":"Catalogue"')
        # Structured data that offers a price goes; the showcase quotes no prices.
        markup = re.sub(r'<script type="application/ld\+json">(?:(?!</script>).)*"price".*?</script>', '', markup, flags=re.S)
        if key.startswith('product-') and key[8:] in by_slug:
            product = by_slug[key[8:]]
            # One view: crumbs across the top, the photograph beside the name, what it is, the sizes and the order button.
            markup = must_sub(r'(<section class="wrap prod">)(<div class="prod-main"><div class="prod-head">)(<div class="crumbs">.*?</div>)(?=<span class="kicker)', r'\1\3\2', markup, key)
            about = re.search(r'<div class="prod-sec" id="about"><h2>About</h2><div class="cp-body"><p>(.*?)</p>(?=<p>)', markup, re.S)
            if not about: raise SystemExit(f'{key}: the About summary moved')
            markup = markup.replace(about[0], about[0].replace(f'<p>{about[1]}</p>', ''), 1)
            markup = must_sub(r'(<div class="prod-head">.*?<p class="cls">[^<]*</p>)', lambda m: f'{m[1]}<p class="prod-sum">{about[1]}</p>', markup, key)
            markup = must_sub(r'<nav class="prod-tabs".*?</nav>', '', markup, key)
            markup = must_sub(r'<form class="buy-form"[^>]*>.*?</form>', lambda m: order_box(product), markup, key)
            markup = re.sub(r'<div class="prod-sec" id="coa">.*?(?=<div class="prod-sec")', '', markup, flags=re.S)
            markup = re.sub(r'<a href="#coa">.*?</a>', '', markup, flags=re.S)
            # The facts list names the presentation only; compounds drop their Verification and Cold chain rows.
            markup = markup.replace('<dt>Presentation</dt><dd>Vial + pen</dd>', '<dt>Presentation</dt><dd>Pen</dd>')
            markup = must_sub(r'<div class="r"><dt>Verification</dt><dd>[^<]*</dd></div>', '', markup, key)
            markup = re.sub(r'<div class="r"><dt>Cold chain</dt><dd>[^<]*</dd></div>', '', markup)
        if key.startswith('compound-') and key[9:] in by_slug:
            product = by_slug[key[9:]]
            markup = compound_rows(markup, product, key)
            markup = must(markup, '<h2>Request</h2></div><div class="cp-body"><p>Add a lot to the basket and request a quote. The quote is priced from the same list as this page, and sending it remains AXIOM&#x27;s act.</p>',
                          '<h2>Order</h2></div><div class="cp-body"><p>Choose a lot on the product page, or message AXIOM on WhatsApp. Every order is confirmed in the chat.</p>', 1, key)
            markup = must_sub(r'<a class="tlink" href="#/request">Open the basket.*?</a>', f'<a class="tlink" target="_blank" rel="noopener" href="{order_link(whatsapp, product, None)}">Ask on WhatsApp {ARROW}</a>', markup, key)
            markup = must(markup, 'Every lot travels with its Certificate of Analysis, stating identity, purity and lot code.',
                          'Every lot is analysed by HPLC / MS for identity and purity before it is listed.', 1, key)
            markup = must_sub(r'<a class="tlink" href="#/standard">See a sample Certificate of Analysis', '<a class="tlink" href="#/standard">Read the standard', markup, key)
        pages[key] = markup
    pages['products'] = edit_products(pages['products'])
    pages['compounds'] = must(pages['compounds'], ', so the guide reads as a reference rather than as a shop.', ', so the guide reads as a reference.', 1, 'compounds')
    pages['compounds'] = must_sub(r'<div class="sp-24"></div><a class="tlink" href="#/price-list">Price list.*?</a>', '', pages['compounds'], 'compounds')
    pages['standard'] = edit_standard(pages['standard'])
    pages['contact'] = edit_contact(pages['contact'], whatsapp)
    pages['faq'] = edit_faq(pages['faq'])
    count_lots(pages, data)
    for key in pages: pages[key] = quiet(key, pen_handling(pages[key]))
    return pages


def quiet(key, s):
    """Numbers stay only where they count something: the pathways, numbered as in the price list."""
    s = re.sub(r'<span class="idx[^"]*">\d\d</span>', '', s)
    s = re.sub(r'(<summary>)<span class="no[^"]*">\d\d</span>', r'\1', s)
    s = re.sub(r'(<div class="hd">)<span class="no">\d\d</span>', r'\1', s)
    if key != 'compounds': s = re.sub(r'(<a class="prow" href="#/(?:products|compounds/[a-z-]+)/[^"]*">)<span class="no[^"]*">\d\d</span>', r'\1', s)
    s = re.sub(r'(<a class="pcard"[^>]*>(?:(?!</a>).)*?)<span class="no[^"]*">\d\d</span>', r'\1', s, flags=re.S)
    s = re.sub(r'(style="[^"]*font-size:)1[1-2](?:\.5)?px', r'\g<1>.75rem', s)
    return s


# Pens ship ready to use, with the mixing water already in (dosage-guide/README.md), so nothing is mixed from a vial.
VIAL = re.compile(r'\bvials?\b|lyophili|reconstitut|once mixed|freeze-dried', re.I)
DRY = re.compile(r'Supplied lyophilised \(freeze-dried\)\. (.*?) ?For in-vitro work, reconstitute [^.]*? swirl until dissolved\. '
                 r'Refrigerate \(2–8 °C\) once reconstituted and avoid repeated freeze–thaw\.', re.S)


def pen_handling(s):
    """Handling for a ready pen: the guide's storage line, without the mixing steps the reference wrote for vials."""
    def ready(m):
        keep = m[1].strip().replace('Store sealed at −20 °C and protect from light.', 'Keep it in the fridge, 2–8 °C. Don&#x27;t freeze it. Keep it out of the light.')
        keep = keep.replace('Fridge, 2–8 °C, once mixed.', 'Fridge, 2–8 °C.').replace('Fridge once mixed.', 'Fridge, 2–8 °C.')
        return f'Supplied as a ready solution in a sealed pen. {keep} Do not shake.'
    s = DRY.sub(ready, s)
    s = s.replace('of each in one vial.', 'of each in one pen.')
    return s.replace('Lyophilised lots are stored and dispatched', 'Lots are stored and dispatched')


def edit_products(s):
    s = must(s, 'Research compounds. One price per lot in rupiah.', 'Research compounds. Choose a size and order on WhatsApp.', 1, 'products')
    s = must(s, '<option value="price">Price, low to high</option><option value="price_desc">Price, high to low</option>', '', 1, 'products')
    return must_sub(r'<a class="tlink pl" href="#/price-list">Printable price list.*?</a>', '', s, 'products')


def edit_standard(s):
    s = must(s, 'Nothing carries the AXIOM mark until it is verified, documented and sourced right. These are the documents, and the sample certificate is below.',
             'Nothing carries the AXIOM mark until it is verified, documented and sourced right.', 1, 'standard')
    s = must(s, '<h3>A Certificate of Analysis per lot</h3><p>The certificate states the compound, the lot code, the method, the purity figure and the date. It travels with the lot and is filed against the order.</p>',
             '<h3>Coded by lot</h3><p>Every unit carries its lot code, so the compound, the method, the purity figure and the date of analysis trace back to one lot.</p>', 1, 'standard')
    s = must_sub(r'<div class="stmt"><span class="idx mono-n">04</span><div><h3>One catalogue</h3>.*?</div></div>', '', s, 'standard')
    s = must(s, '<span class="idx mono-n">06</span><div><h3>A direct line', '<span class="idx mono-n">04</span><div><h3>A direct line', 1, 'standard')
    s = must_sub(r'<section class="band" id="coa">.*?</section>', '', s, 'standard')
    return must_sub(r'<div class="stmt"><span class="idx mono-n">04</span><div><h3>The acknowledgement</h3>.*?</div></div>', '', s, 'standard')


def edit_contact(s, whatsapp):
    s = must(s, 'One team, one line. Quotes go through the request form so that they become a record; everything else is a message away.',
             'One team, one line. Orders and questions go to the same WhatsApp chat.', 1, 'contact')
    s = must(s, 'Monday to Saturday · 09.00 to 18.00 WIB', 'Monday to Saturday · working hours', 1, 'contact')
    s = must(s, '<span class="kicker">Quotes</span>', '<span class="kicker">Orders</span>', 1, 'contact')
    s = must(s, 'Assemble the basket and submit a request. It reaches the team as a record, with a number, before any conversation starts.',
             'Choose a product and its size, then order on WhatsApp. The message names what you chose, and AXIOM confirms the rest in the chat.', 1, 'contact')
    s = must(s, '<a class="btn btn-solid" href="#/request">Open the request</a>', f'<a class="btn btn-solid" target="_blank" rel="noopener" href="https://wa.me/{whatsapp}">{WA_ICON} Message on WhatsApp</a><a class="tlink" href="#/order">Order form {ARROW}</a>', 1, 'contact')
    return must(s, ' Prices in IDR.', '', 1, 'contact')


FAQ_DROP = ['How does delivery work?', 'How is payment made?', 'How long is a quote valid?', 'Why are peptide prices not shown to everyone?']


def edit_faq(s):
    s = re.sub(r'<script type="application/ld\+json">.*?</script>', '', s, flags=re.S)  # restated the dropped answers
    for q in FAQ_DROP:
        s = must_sub(r'<details name="faq"><summary><span class="no mono-n">\d+</span>' + re.escape(q) + r'.*?</details>', '', s, 'faq')
    s = must(s, 'A Certificate of Analysis accompanies each lot, and a sample is published on the standard page.', 'A lot that does not meet the threshold is not listed.', 1, 'faq')
    s = must_sub(r'<a class="tlink" href="#/process">Process.*?</a>', f'<a class="tlink" href="#/standard">The standard {ARROW}</a>', s, 'faq')
    s = must(s, 'The questions a clinic manager asks before the first order.', 'What researchers ask before the first order.', 1, 'faq')
    n = iter(range(1, 100))
    return re.sub(r'(<summary><span class="no mono-n">)\d+(</span>)', lambda m: f'{m[1]}{next(n):02d}{m[2]}', s)


def check_links(pages, extra=()):
    """No page may link to a route or product the showcase removed, or name a device."""
    bad = re.compile(r'href="#/(' + '|'.join(map(re.escape, REMOVED_ROUTES)) + r')(?=[/?"])')
    for key, markup in list(pages.items()) + list(extra):
        m = bad.search(markup)
        if m: raise SystemExit(f'{key} still links to #/{m[1]}: {markup[max(0, m.start() - 80):m.end() + 40]}')
        for slug in re.findall(r'href="#/products/([a-z0-9-]+)"', markup):
            if 'product-' + slug not in pages: raise SystemExit(f'{key} links to #/products/{slug}, which the catalogue does not have')
        m = VIAL.search(markup)
        if m: raise SystemExit(f'{key} still describes a vial: {markup[max(0, m.start() - 90):m.end() + 60]}')
        m = NOT_CARRIED.search(re.sub(r'<[^>]+>', ' ', markup)) or re.search(r'kind=device', markup)
        if m: raise SystemExit(f'{key} still names a device: {markup[max(0, m.start() - 80):m.end() + 80] if "kind=" in m[0] else m[0]}')
