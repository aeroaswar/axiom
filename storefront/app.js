// AXIOM storefront: views by hash route, and an order that stays on every page until it is sent on WhatsApp.
(function () {
  'use strict';
  var DATA = window.AXIOM, $ = function (s, el) { return (el || document).querySelector(s); }, $$ = function (s, el) { return Array.from((el || document).querySelectorAll(s)); };
  var main = $('#main'), still = matchMedia('(prefers-reduced-motion: reduce)');
  var bySlug = {}, byPath = {}, lots = {};
  DATA.pathways.forEach(function (w) { byPath[w.slug] = w; w.compounds = DATA.compounds.filter(function (c) { return c.path === w.slug; }); });
  DATA.compounds.forEach(function (c) {
    bySlug[c.slug] = c;
    c.lots.forEach(function (l) { lots[l[0]] = {sku: l[0], dose: l[1], compound: c, line: c.name + ' ' + l[1]}; });
    c.find = [c.name, c.cls, byPath[c.path].name].concat(c.syn, c.lots.map(function (l) { return l[1]; })).join(' ').toLowerCase();
  });
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function icon(id) { return '<svg aria-hidden="true"><use href="#' + id + '"></use></svg>'; }
  function many(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  // The standalone file carries its photographs inside it (package.py sets AXIOM_ASSETS).
  var INSIDE = window.AXIOM_ASSETS;
  function asset(path) { return INSIDE ? INSIDE[path] : path; }
  function photo(c, sizes, extra) {
    var f = 'assets/stone-' + c.slug, src = INSIDE ? 'src="' + asset(f + '.webp') + '"' : 'src="' + f + '-640.webp" srcset="' + f + '-640.webp 640w, ' + f + '.webp 1254w" sizes="' + sizes + '"';
    return '<img ' + src + ' width="1254" height="1254" alt="' + esc(c.name + ' ' + (c.as === 'Pen' ? 'pen' : 'nasal spray') + ', ' + c.lots[0][1] + ', on stone') + '" ' + (extra || '') + '>';
  }

  function address(state, t, url) { try { history.replaceState(state, t, url); } catch (e) {} }

  // ---------- the order ----------
  // Only the chosen sizes are kept in this browser. Name, phone, address and notes live in memory and go nowhere but the message.
  var KEY = 'axiom-design-order', MAX = 99, order = {};
  try { order = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  Object.keys(order).forEach(function (sku) {
    var n = Math.floor(Number(order[sku]));
    if (!lots[sku] || !(n > 0)) delete order[sku]; else order[sku] = Math.min(n, MAX);
  });
  function chosen() { return Object.keys(lots).filter(function (sku) { return order[sku]; }).map(function (sku) { return lots[sku]; }); }
  function total() { return chosen().reduce(function (n, l) { return n + order[l.sku]; }, 0); }
  function set(sku, n) {
    if (!lots[sku]) return;
    if (n > 0) order[sku] = Math.min(n, MAX); else delete order[sku];
    try { localStorage.setItem(KEY, JSON.stringify(order)); } catch (e) {}
    paint();
  }

  // A size in the catalogue is one button that never changes width, so nothing moves when it is chosen. Quantities are set on
  // the compound page and in the order.
  function choice(lot) {
    return '<div class="size still" data-sku="' + lot.sku + '"><button type="button" class="pick" aria-pressed="false" aria-label="' + esc(lot.line) + '"><span>' + esc(lot.dose) + '</span><b hidden></b></button></div>';
  }
  // A size that adds, then counts.
  function size(lot, label) {
    return '<div class="size" data-sku="' + lot.sku + '"><button type="button" class="step" data-step="-1" aria-label="One fewer ' + esc(lot.line) + '" hidden>−</button>' +
      '<button type="button" class="pick" aria-pressed="false" aria-label="' + esc(lot.line) + '"><span>' + esc(label || lot.dose) + '</span><b hidden></b></button>' +
      '<button type="button" class="step" data-step="1" aria-label="One more ' + esc(lot.line) + '" hidden>+</button></div>';
  }
  function paintSize(el) {
    var n = order[el.dataset.sku] || 0, b = $('b', el);
    el.classList.toggle('on', n > 0);
    $('.pick', el).setAttribute('aria-pressed', String(n > 0));
    $$('.step', el).forEach(function (s) { s.hidden = !n; });
    b.hidden = !n || (el.classList.contains('still') && n < 2); b.textContent = n ? '× ' + n : '';
  }
  document.addEventListener('click', function (e) {
    var button = e.target.closest('.size button'); if (!button) return;
    var el = button.closest('.size'), sku = el.dataset.sku, n = order[sku] || 0;
    set(sku, button.dataset.step ? n + Number(button.dataset.step) : n ? 0 : 1);
    if (button.hidden) $('.pick', el).focus();
  });

  var dialog = $('#order'), form = $('form', dialog), list = $('.lines', dialog), status = $('.status', dialog), basket = $('.basket');
  var details = {name: '', phone: '', address: '', area: '', city: '', postal: '', detail: '', notes: '', ruo: false}, tried = false;
  function line(lot) {
    var li = document.createElement('li');
    li.dataset.sku = lot.sku;
    li.innerHTML = '<a href="#/catalogue/' + lot.compound.slug + '">' + esc(lot.line) + '</a><span class="stepper"><button type="button" data-step="-1" aria-label="One fewer ' + esc(lot.line) + '">−</button><b></b><button type="button" data-step="1" aria-label="One more ' + esc(lot.line) + '">+</button></span>';
    return li;
  }
  function paint() {
    var picked = chosen(), have = {}, n = total();
    $$('.size').forEach(paintSize);
    $$('[data-in]').forEach(function (el) {
      var count = byPath[el.dataset.in].compounds.reduce(function (t, c) { return t + c.lots.filter(function (l) { return order[l[0]]; }).length; }, 0);
      el.hidden = !count; el.textContent = count ? count + ' chosen' : '';
    });
    Array.from(list.children).forEach(function (li) { if (order[li.dataset.sku]) have[li.dataset.sku] = li; else li.remove(); });
    picked.forEach(function (lot, i) {
      var li = have[lot.sku] || line(lot);
      $('b', li).textContent = order[lot.sku];
      if (list.children[i] !== li) list.insertBefore(li, list.children[i] || null);
    });
    $('.empty', dialog).hidden = n > 0;
    ['.chosen', '.details', 'footer'].forEach(function (q) { $(q, dialog).hidden = !n; });
    $$('[data-count]').forEach(function (el) { el.textContent = n || ''; });
    $('.order-open').setAttribute('aria-label', n ? 'Request, ' + many(n, 'item') : 'Request, empty');
    basket.hidden = !n || dialog.open;
    document.body.classList.toggle('has-basket', n > 0);
    $('[data-basket-count]').textContent = many(n, 'item');
    $('[data-basket-lines]').textContent = picked.map(function (l) { return l.line + ' × ' + order[l.sku]; }).join(', ');
    if (tried) validate();
  }
  list.addEventListener('click', function (e) {
    var b = e.target.closest('button'), li = e.target.closest('li'); if (!b) return;
    var next = li.nextElementSibling || li.previousElementSibling;
    set(li.dataset.sku, (order[li.dataset.sku] || 0) + Number(b.dataset.step));
    if (!li.isConnected) (next && next.isConnected ? $('button', next) : form.elements.name).focus();
  });
  function openOrder() { status.textContent = ''; if (!dialog.open) { dialog.showModal(); $('.body', dialog).scrollTop = 0; } paint(); }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-open-order]')) openOrder(); });
  dialog.addEventListener('click', function (e) {
    if (e.target === dialog || e.target.closest('[data-close]')) dialog.close();
    if (e.target.closest('.lines a')) dialog.close();
    if (e.target.closest('[data-clear]')) { order = {}; tried = false; $$('.err', dialog).forEach(function (p) { p.hidden = true; }); set('', 0); try { localStorage.setItem(KEY, '{}'); } catch (x) {} paint(); $('.empty .btn', dialog).focus(); }
  });
  dialog.addEventListener('close', paint);
  ['name', 'phone', 'address', 'area', 'city', 'postal', 'detail', 'notes'].forEach(function (k) { form.elements[k].addEventListener('input', function () {
    if (k === 'postal') this.value = this.value.replace(/\D/g, '').slice(0, 5);  // Indonesian postcodes are five digits
    details[k] = this.value; if (tried) validate(); }); });
  form.elements.ruo.addEventListener('change', function () { details.ruo = this.checked; if (tried) validate(); });
  function problem(key, control, text) {
    var p = $('#err-' + key);
    p.hidden = !text; p.textContent = text;
    if (control) control.setAttribute('aria-invalid', String(!!text));
    return text ? control || $('[data-close]', dialog) : null;
  }
  function validate() {
    var n = total();
    return [problem('lines', null, n ? '' : 'Choose at least one size.'),
      problem('name', form.elements.name, details.name.trim() ? '' : 'Required'),
      problem('phone', form.elements.phone, !details.phone.trim() ? 'Required' : (details.phone.match(/\d/g) || []).length < 6 ? 'Enter a valid phone number.' : ''),
      problem('address', form.elements.address, details.address.trim() ? '' : 'Required'),
      problem('area', form.elements.area, details.area.trim() ? '' : 'Required'),
      problem('city', form.elements.city, details.city.trim() ? '' : 'Required'),
      problem('postal', form.elements.postal, !details.postal.trim() ? 'Required' : /^\d{5}$/.test(details.postal.trim()) ? '' : 'Enter a 5-digit postcode.'),
      problem('ruo', form.elements.ruo, !n || details.ruo ? '' : 'Confirm the request is for research use only.')].filter(Boolean);
  }
  // What the client chose and typed is bold in the chat: WhatsApp reads *text* as bold. The invoice builder reads this message.
  function bold(t) { return '*' + t.replace(/\*/g, '') + '*'; }
  function message() {
    var text = ['Hello AXIOM, I would like to order:', ''];
    chosen().forEach(function (l, i) { text.push((i + 1) + '. ' + bold(l.line + ' × ' + order[l.sku])); });
    text.push('');
    // The address parts join on one line, street to postal code, which the invoice reads as the client's address.
    var t = function (k) { return details[k].trim(); };
    var all = {address: [t('address'), t('detail'), t('area'), [t('city'), t('postal')].filter(Boolean).join(' ')].filter(Boolean).join('\n')};
    [['Name', 'name'], ['Phone', 'phone'], ['Address', 'address'], ['Notes', 'notes']].forEach(function (d) {
      var v = (d[1] in all ? all[d[1]] : details[d[1]]).trim().replace(/\s*\n\s*/g, ', ');
      if (v) text.push(d[0] + ': ' + bold(v));
    });
    text.push('', 'I confirm this order is for research use only.');
    return text.join('\n');
  }
  function ready() {
    tried = true;
    var p = validate();
    if (p.length) p[0].focus();
    return !p.length;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!ready()) return;
    var a = document.createElement('a');
    a.href = 'https://wa.me/' + DATA.whatsapp + '?text=' + encodeURIComponent(message());
    a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    status.textContent = 'The chat is opening with your request. Press send there to place it.';
  });

  // ---------- views ----------
  function head(title, lead) { return '<header class="head"><div class="wrap"><h1>' + title + '</h1>' + (lead ? '<p class="lead">' + lead + '</p>' : '') + '</div></header>'; }
  var ALL = DATA.compounds.length;

  function home() {
    return '<section class="hero"><div class="scene"><img src="' + asset('assets/hero-retatrutide.webp') + '" alt="AXIOM Retatrutide 5 mg pen resting on limestone" width="2633" height="1674" fetchpriority="high"><div class="wrap"><div class="copy"><h1>Built for <br>better <br>research.</h1><p>Documented research materials, backed by chromatography and mass spectrometry. Coded by lot. Delivered cold chain to the door.</p><a class="btn" href="#/catalogue">Explore the catalogue</a></div></div></div></section>' +
      '<section class="sec"><div class="wrap split"><div><h2>Research, with a reference.</h2><p class="lead">' + ALL + ' research compounds in nine pathways, each documented by lot.</p></div><ul class="ways">' +
      DATA.pathways.map(function (w) { return '<li><a href="#/catalogue/' + w.slug + '"><b>' + esc(w.name) + '</b><span>' + esc(w.summary) + '</span><i>' + w.compounds.length + '</i></a></li>'; }).join('') + '</ul></div></section>' +
      '<section class="stone"><img src="' + asset('assets/stone-light.webp') + '" alt="" loading="lazy" width="1536" height="1024"><div class="wrap"><div><h2>One mark. <br>One standard.</h2><p>Identity, purity and method, analysed for every lot by HPLC / MS. A lot that does not meet ≥ 98% is not listed.</p><a class="link" href="#/standard">Read the standard</a></div></div></section>';
  }

  function row(c) {
    return '<li class="row" data-slug="' + c.slug + '"><div class="who"><h3><a href="#/catalogue/' + c.slug + '">' + esc(c.name) + '</a></h3><p>' + esc(c.cls) + (c.as === 'Pen' ? '' : ' · ' + esc(c.as)) + '</p></div>' +
      '<div class="sizes" role="group" aria-label="' + esc(c.name) + ' sizes">' + c.lots.map(function (l) { return choice(lots[l[0]]); }).join('') + '</div></li>';
  }
  function catalogue() {
    return head('Catalogue', 'Research compounds. Tap a size to add it, or open a compound to read about it.') +
      '<div class="tools"><div class="wrap"><label class="search"><svg aria-hidden="true"><use href="#i-search"></use></svg><input id="q" type="search" placeholder="Search by name or abbreviation" aria-label="Search the catalogue" autocomplete="off"></label><span class="found" role="status"></span></div>' +
      '<nav class="jump wrap" aria-label="Pathways">' + DATA.pathways.map(function (w) { return '<a href="#/catalogue/' + w.slug + '" data-jump="' + w.slug + '">' + esc(w.name) + '</a>'; }).join('') + '</nav></div>' +
      '<div class="none wrap" hidden><h2></h2><p>Check the spelling, or search by abbreviation.</p><button type="button" class="btn" data-all>Show all compounds</button></div>' +
      DATA.pathways.map(function (w) {
        var first = bySlug[w.lead] || w.compounds[0];
        return '<section class="path" id="p-' + w.slug + '" data-path="' + w.slug + '"><div class="wrap"><figure class="look"><a href="#/catalogue/' + first.slug + '" tabindex="-1" aria-hidden="true">' + photo(first, '(max-width: 1000px) 100vw, 460px', 'loading="lazy"') + '</a></figure>' +
          '<div class="rows"><header><h2>' + esc(w.name) + '</h2><p>' + esc(w.summary) + ' <span class="in" data-in="' + w.slug + '" hidden></span></p></header><ul>' + w.compounds.map(row).join('') + '</ul></div></div></section>';
      }).join('');
  }
  // The photograph beside a pathway is the compound you point at or reach with the keyboard.
  function watchLooks() {
    $$('.path').forEach(function (path) {
      var link = $('.look a', path), now = link.getAttribute('href').split('/').pop(), want;
      function show(slug) {
        want = slug;
        if (slug === now) return;
        var holder = document.createElement('div');
        holder.innerHTML = photo(bySlug[slug], '460px');
        var img = holder.firstChild;
        function swap() {
          if (want !== slug || now === slug) return;
          now = slug; link.href = '#/catalogue/' + slug;
          var old = $('img', link);
          link.appendChild(img);
          if (still.matches || !img.animate) return old.remove();
          img.animate([{opacity: 0}, {opacity: 1}], {duration: 360, easing: 'ease-out'}).onfinish = function () { $$('img', link).slice(0, -1).forEach(function (x) { x.remove(); }); };
        }
        if (img.decode) img.decode().then(swap, swap); else img.onload = swap;
      }
      $('ul', path).addEventListener('pointerover', function (e) { var r = e.target.closest('.row'); if (r && e.pointerType === 'mouse') show(r.dataset.slug); });
      $('ul', path).addEventListener('focusin', function (e) { var r = e.target.closest('.row'); if (r) show(r.dataset.slug); });
    });
  }
  function watchCatalogue(q) {
    var input = $('#q'), found = $('.found'), none = $('.none');
    function find(text, keep) {
      var words = text.toLowerCase().split(/\s+/).filter(Boolean), n = 0;
      $$('.path').forEach(function (path) {
        var shown = 0;
        $$('.row', path).forEach(function (r) {
          var ok = words.every(function (w) { return bySlug[r.dataset.slug].find.indexOf(w) >= 0; });
          r.hidden = !ok; if (ok) shown++;
        });
        path.hidden = !shown; n += shown;
      });
      found.textContent = words.length ? many(n, 'compound') : '';
      none.hidden = n > 0; $('h2', none).textContent = 'Nothing matches “' + text.trim() + '”.';
      $('.jump').hidden = words.length > 0;
      if (!keep) { address(history.state, '', '#/catalogue' + (words.length ? '?q=' + encodeURIComponent(text.trim()) : '')); here = location.hash; }
    }
    input.value = q.q || ''; if (q.q) find(q.q, true);
    input.addEventListener('input', function () { find(input.value); });
    $('[data-all]').addEventListener('click', function () { input.value = ''; find(''); input.focus(); });
    if (q.focus) { address(null, '', '#/catalogue'); here = location.hash; input.focus(); }
    // The pathway on screen is marked in the jump list.
    var marks = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { $$('[data-jump]').forEach(function (a) { var on = a.dataset.jump === e.target.dataset.path; if (on) { a.setAttribute('aria-current', 'true'); if (a.parentNode.scrollTo) a.parentNode.scrollTo({left: a.offsetLeft - 24, behavior: still.matches ? 'auto' : 'smooth'}); } else a.removeAttribute('aria-current'); }); } });
    }, {rootMargin: '-30% 0px -65% 0px'});
    $$('.path').forEach(function (p) { marks.observe(p); });
    watchLooks();
    return function () { marks.disconnect(); };
  }

  function fact(k, v) { return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>'; }
  function compound(c) {
    var w = byPath[c.path], others = w.compounds.filter(function (x) { return x !== c; });
    return '<article class="one"><div class="wrap top"><p class="crumbs"><a href="#/catalogue">Catalogue</a><span>/</span><a href="#/catalogue/' + w.slug + '">' + esc(w.name) + '</a></p>' +
      '<figure>' + photo(c, '(max-width: 700px) 100vw, 640px', 'fetchpriority="high"') + '</figure>' +
      '<div class="say"><h1>' + esc(c.name) + '</h1><p class="cls">' + esc(c.cls) + '</p><p class="what">For in-vitro laboratory research only.</p>' +
      '<h2 class="sr">Sizes</h2><ul class="lots">' + c.lots.map(function (l) { return '<li><span>' + esc(l[1]) + '<i>' + esc(c.as) + '</i></span>' + size(lots[l[0]], 'Add') + '</li>'; }).join('') + '</ul>' +
      '<p class="note">You send the request in the chat. AXIOM confirms the total there.</p></div></div>' +
      '<div class="wrap facts"><section class="split"><h2>Status</h2><div><p>Research Use Only. Supplied for in-vitro laboratory research. Not a medicine, food, cosmetic or supplement, and not for human or veterinary use.' + (c.regulated ? ' This compound is regulated as a medicine in some countries; buyers are responsible for the legality of import, possession and handling.' : '') + '</p><dl>' + fact('Status', 'Research Use Only') + fact('Supplied for', 'In-vitro laboratory research') + (c.regulated ? fact('Regulation', 'Regulated in some countries') : '') + '</dl></div></section>' +
      '<section class="split"><h2>Handling</h2><div><p>' + esc(c.handling) + '</p><p class="note">Laboratory handling for in-vitro work. It is not usage guidance.</p></div></section>' +
      '<section class="split"><h2>Verification</h2><div><p>Every lot is analysed by HPLC / MS for identity and purity before it is listed. <a href="#/standard">Read the standard</a></p><dl>' + fact('Purity method', 'HPLC / MS') + fact('Threshold held', '≥ 98%') + '</dl></div></section>' +
      (others.length ? '<section class="split"><h2>Also in ' + esc(w.name) + '</h2><ul class="also">' + others.map(function (x) { return '<li><a href="#/catalogue/' + x.slug + '"><b>' + esc(x.name) + '</b><span>' + esc(x.cls) + '</span></a></li>'; }).join('') + '</ul></section>' : '') + '</div></article>';
  }

  function statement(t, p, extra) { return '<section class="split"><h2>' + t + '</h2><div><p>' + p + '</p>' + (extra || '') + '</div></section>'; }
  function standard() {
    return head('The standard', 'Nothing carries the AXIOM mark until it is verified, documented and sourced right.') + '<div class="wrap facts">' +
      statement('HPLC / MS on every lot', 'Every peptide lot is analysed by high-performance liquid chromatography and mass spectrometry to confirm identity and a purity at or above ≥ 98%. A lot that does not meet the threshold is not listed.', '<p class="figure">≥ 98%<span>Purity threshold</span></p>') +
      statement('Coded by lot', 'Every unit carries its lot code, so the compound, the method, the purity figure and the date of analysis trace back to one lot.') +
      statement('Cold chain', 'Lots are stored and dispatched temperature-managed, in protective, tamper-evident packaging, with the lot code on every unit.') +
      statement('A direct line', 'One team answers handling questions before and after a request, in one chat, in working hours.') +
      '<h2 class="mid">What AXIOM supplies, and to whom</h2>' +
      statement('Research Use Only', 'Peptides are intended exclusively for in-vitro laboratory and scientific research. They are not drugs, food, cosmetics or supplements, and not for human or veterinary consumption, diagnosis or treatment.') +
      statement('No usage guidance', 'AXIOM does not provide, store or generate dosing, administration or usage guidance of any kind. The catalogue describes identity, handling and verification only.') +
      statement('Jurisdiction', 'Several compounds are controlled or regulated in some territories. Buyers are solely responsible for the legality of import, possession and handling. AXIOM makes no representation of legality in any territory.') + '</div>';
  }
  function faq() {
    var qa = [['How are peptide lots stored and handled?', 'As laboratory practice: pens and nasal sprays are supplied as ready solutions, sealed. Store refrigerated at 2–8 °C, protected from light. Do not freeze. Do not shake.'],
      ['What purity does AXIOM hold?', 'Every peptide lot is analysed by HPLC / MS to confirm identity and a purity at or above ≥ 98%. A lot that does not meet the threshold is not listed.'],
      ['Are any products consumer products?', 'No. Peptides are supplied strictly for in-vitro laboratory research and are not for human or veterinary consumption, diagnosis or treatment.'],
      ['Does AXIOM provide usage guidance?', 'No. AXIOM does not provide dosing, administration or usage guidance of any kind, in any channel. The catalogue describes identity, handling and verification only.']];
    return head('Questions', 'What researchers ask before the first request.') + '<div class="wrap facts">' + qa.map(function (x) { return statement(x[0], x[1]); }).join('') + '</div>';
  }
  function contact() {
    return head('Contact', 'Requests and questions go to the same chat.') + '<div class="wrap facts"><section class="split"><h2>Requests</h2><div><p>Choose a product and its size, then send the request. It opens the chat with AXIOM, which confirms the rest there.</p><p>Monday to Saturday · working hours</p><a class="btn" href="#/catalogue">Open the catalogue</a></div></section></div>';
  }

  // ---------- routes ----------
  // Addresses from the earlier storefront lead to the same things here.
  function moved(path, q) {
    var m;
    if ((m = path.match(/^\/products\/([a-z0-9-]+)$/)) || (m = path.match(/^\/compounds\/[a-z-]+\/([a-z0-9-]+)$/))) return '/catalogue/' + m[1];
    if ((m = path.match(/^\/compounds\/([a-z-]+)$/))) return '/catalogue/' + m[1];
    if (path === '/products') return '/catalogue' + (q.pathway ? '/' + q.pathway : q.q ? '?q=' + encodeURIComponent(q.q) : '');
    if (path === '/compounds') return '/catalogue';
    if (path === '/order') { if (q.add && lots[q.add] && !order[q.add]) set(q.add, 1); setTimeout(openOrder); return '/catalogue'; }
    return null;
  }
  var here = null, places = {}, byLink = false, leave = function () {};
  function parse() {
    var raw = location.hash.replace(/^#/, '') || '/', i = raw.indexOf('?'), q = {};
    if (raw.charAt(0) !== '/') return null;
    if (i >= 0) raw.slice(i + 1).split('&').forEach(function (kv) { var p = kv.split('='); try { q[p[0]] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); } catch (e) {} });
    return {path: (i >= 0 ? raw.slice(0, i) : raw).replace(/(.)\/$/, '$1'), q: q};
  }
  function render() {
    var r = parse(); if (!r) return;
    var to = moved(r.path, r.q);
    if (to) { address(null, '', '#' + to); return render(); }
    var first = here === null, seg = (r.path.match(/^\/catalogue\/([a-z0-9-]+)$/) || [])[1], view = 'home', html, way = null;
    if (seg && bySlug[seg]) { view = 'compound'; html = compound(bySlug[seg]); }
    else if (r.path === '/catalogue' || (seg && byPath[seg])) { view = 'catalogue'; way = seg; }
    else if (r.path === '/standard') { view = 'standard'; html = standard(); }
    else if (r.path === '/faq') { view = 'faq'; html = faq(); }
    else if (r.path === '/contact') { view = 'contact'; html = contact(); }
    else if (r.path === '/') html = home();
    else { address(null, '', '#/'); html = home(); }
    var same = view === 'catalogue' && main.dataset.view === 'catalogue';
    here = location.hash;
    if (!same) {
      leave(); leave = function () {};
      main.dataset.view = view;
      document.body.dataset.view = view;
      main.innerHTML = view === 'catalogue' ? catalogue() : html;
      if (view === 'catalogue') leave = watchCatalogue(r.q);
      paint();
      if (!first && !still.matches && main.animate) main.animate([{opacity: 0}, {opacity: 1}], {duration: 420, easing: 'cubic-bezier(.2,.6,.2,1)'});
      if (!still.matches) $$('img', main).forEach(function (img) { if (!img.complete && img.animate) img.addEventListener('load', function () { img.animate([{opacity: 0}, {opacity: 1}], {duration: 500, easing: 'ease-out'}); }, {once: true}); });
    }
    $$('nav a[href^="#/"]').forEach(function (a) { if (a.dataset.jump) return; var on = a.getAttribute('href') !== '#/' && r.path.indexOf(a.getAttribute('href').slice(1)) === 0; if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var h1 = $('h1', main);
    document.title = (view === 'home' ? 'Built for better research.' : h1.textContent) + ' — AXIOM';
    menu(false);
    if (dialog.open) dialog.close();
    if (way) { var target = $('#p-' + way); target.scrollIntoView({behavior: same && !still.matches ? 'smooth' : 'auto'}); }
    else if (!byLink && places[here]) scrollTo(0, places[here]);
    else if (!same) scrollTo(0, 0);
    if (!first && !r.q.focus) main.focus({preventScroll: true});
    byLink = false;
    lit();
  }
  var nav = $('#nav'), toggle = $('.menu');
  function menu(open) { nav.classList.toggle('open', open); toggle.setAttribute('aria-expanded', String(open)); }
  toggle.addEventListener('click', function () { menu(!nav.classList.contains('open')); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]'); if (!a) return;
    if (a.classList.contains('skip')) { e.preventDefault(); main.focus(); return; }
    byLink = true;
    if (a.getAttribute('href') === location.hash) { e.preventDefault(); render(); }
  });
  // The catalogue's sticky filter row repaints the page's bronze glow; it needs its live top to line the glow up
  // with the fixed layer behind it before it sticks (site.css, .tools).
  function lit() { var t = $('.tools', main); if (t) t.style.setProperty('--y', t.getBoundingClientRect().top + 'px'); }
  addEventListener('scroll', function () { if (location.hash === here) places[here] = scrollY; lit(); }, {passive: true});
  addEventListener('resize', lit);
  addEventListener('hashchange', render);
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  render();
})();
