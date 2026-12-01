// Asset paths resolve to embedded copies in the self-contained package (package.py sets window.__ASSET).
function asset(path) { return (window.__ASSET || {})[path] || path; }

// Keep page titles, active navigation and keyboard navigation in sync with routing.
document.addEventListener('click', function (event) {
  var link = event.target.closest('a[href="#catalog"],a[href="#main"]');
  if (!link) return;
  var target = document.querySelector(link.getAttribute('href'));
  if (!target) return;
  event.preventDefault();
  target.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  target.setAttribute('tabindex','-1');
  target.focus({preventScroll:true});
});
// Calm browsing: pages and photographs arrive with a short fade, and going back returns to where you were.
(function () {
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var places = {}, here = location.hash, byLink = false, first = true;
  document.addEventListener('click', function (event) { if (event.target.closest('a[href^="#/"]')) byLink = true; }, true);
  // What is already in the order, said on its card and product page.
  function inOrder(main) {
    var order = {};
    try { order = JSON.parse(localStorage.getItem('axiom-design-order')) || {}; } catch (e) {}
    function chosen(slug) {
      var p = window.__DATA.products.find(function (x) { return x.slug === slug; });
      return p ? p.variants.filter(function (v) { return order[v.sku] > 0; }) : [];
    }
    main.querySelectorAll('.pcard[data-compound]').forEach(function (card) {
      var place = card.querySelector('.pr'), old = card.querySelector('.in-order');
      if (old) old.remove();
      if (place && chosen(card.dataset.compound).length) place.insertAdjacentHTML('beforeend', '<span class="in-order">In your order</span>');
    });
    var key = main.dataset.view || '', buy = main.querySelector('.buy');
    if (!buy || key.indexOf('product-') !== 0) return;
    var list = chosen(key.slice(8)); if (!list.length) return;
    var line = document.createElement('p');
    line.className = 'in-order-line';
    line.textContent = 'In your order: ' + list.map(function (v) { return v.dose + ' × ' + order[v.sku]; }).join(', ') + '. ';
    var link = document.createElement('a'); link.href = '#/order'; link.className = 'tlink'; link.textContent = 'See your order';
    line.appendChild(link); buy.appendChild(line);
  }
  window.addEventListener('axiom:hash', function () { here = location.hash; });
  window.addEventListener('scroll', function () { if (location.hash === here) places[here] = window.scrollY; }, {passive: true});
  window.addEventListener('axiom:route', function () {
    var main = document.querySelector('#main'), moved = here !== location.hash;
    here = location.hash;
    if (moved && !byLink && places[here]) { var y = places[here]; requestAnimationFrame(function () { window.scrollTo(0, y); }); }
    if (moved && !first && main.animate && !still.matches) main.animate([{opacity: 0}, {opacity: 1}], {duration: 420, easing: 'cubic-bezier(.2,.6,.2,1)'});
    byLink = false; first = false;
    var arrived = main; setTimeout(function () { inOrder(arrived); });
    if (still.matches) return;
    main.querySelectorAll('img').forEach(function (img) {
      if (img.complete || !img.animate) return;
      img.addEventListener('load', function () { img.animate([{opacity: 0}, {opacity: 1}], {duration: 600, easing: 'ease-out'}); }, {once: true});
    });
  });
})();

window.addEventListener('axiom:route', function (event) {
  var path = event.detail.path;
  document.querySelectorAll('.nav-links a').forEach(function (a) {
    var target = a.getAttribute('href').slice(1);
    if (path.indexOf(target) === 0) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  var title = document.querySelector('#main h1');
  document.title = (path === '/' ? 'Built for better research.' : title ? title.textContent.trim() : 'The AXIOM standard') + ' — AXIOM';
  document.querySelector('#main').dataset.view = event.detail.key;
  // The closing band stays off the pages where people choose, so nothing competes with the choice.
  if (/^(compounds|standard|faq|contact)$/.test(event.detail.key)) {
    var main = document.querySelector('#main');
    var stoneEnd = document.createElement('section');
    stoneEnd.className = 'stone-page-end';
    stoneEnd.setAttribute('aria-label', 'The AXIOM standard');
    stoneEnd.innerHTML = '<img src="' + asset('assets/stone-dark.webp') + '" alt="" loading="lazy"><div class="wrap"><p class="ed-label">The AXIOM standard</p><h2>Considered. <br>In every detail.</h2><a class="ed-text-link" href="#/standard">Explore our standard <svg class="ic-sv" aria-hidden="true"><use href="#i-arrow"></use></svg></a></div>';
    main.appendChild(stoneEnd);
  }
  if (event.detail.key === 'home') {
    document.querySelectorAll('[data-home-filter]').forEach(function (button) {
      button.addEventListener('click',function () {
        var category=button.dataset.homeFilter;
        var cards=Array.from(document.querySelectorAll('[data-home-card]'));
        var matches=cards.filter(function(card){return category==='all'||card.dataset.pathway===category;});
        var visible=matches.slice(0,4);
        cards.forEach(function(card){card.hidden=visible.indexOf(card)===-1;});
        document.querySelectorAll('[data-home-filter]').forEach(function(tab){tab.setAttribute('aria-pressed',String(tab===button));});
        document.querySelector('.ed-filter-count').textContent='Showing '+visible.length+' of '+matches.length;
        var link=document.querySelector('[data-home-view-all]');
        link.href='#/products?kind=peptide'+(category==='all'?'':'&pathway='+encodeURIComponent(category));
        link.innerHTML='View all '+matches.length+' compounds <svg class="ic-sv" aria-hidden="true"><use href="#i-arrow"></use></svg>';
      });
    });
  }
});

// Mobile order bar: mirrors the product's chosen size while the order box is out of view, and opens the order form
// through the box's own link so the size stays in one place.
(function () {
  var disposeBar = function () {};
  window.addEventListener('axiom:route', function () {
    disposeBar();
    var main = document.querySelector('#main');
    var buy = main.querySelector('.buy');
    if (!buy) return;
    var bar = document.createElement('div');
    bar.className = 'buy-bar is-off';
    bar.innerHTML = '<div class="bb-info"><span class="bb-size"></span><span class="bb-name"></span></div><a class="bb-add">Order on WhatsApp</a>';
    main.appendChild(bar);
    var size = bar.querySelector('.bb-size'), name = bar.querySelector('.bb-name'), order = bar.querySelector('.bb-add');
    var heading = main.querySelector('.prod-head h1');
    var phone = window.matchMedia('(max-width: 700px)');
    var boxVisible = true;
    function sync() {
      var chosen = buy.querySelector('.size.on .d'), link = buy.querySelector('[data-order]');
      size.textContent = chosen ? chosen.textContent : '';
      name.textContent = heading ? heading.textContent.trim() : '';
      if (link) { order.setAttribute('href', link.getAttribute('href')); order.target = link.target; order.rel = link.rel; }
      var show = phone.matches && !boxVisible && !!link;
      bar.classList.toggle('is-off', !show);
      bar.setAttribute('aria-hidden', String(!show));
      order.tabIndex = show ? 0 : -1;
      document.body.classList.toggle('has-buy-bar', phone.matches);
    }
    // The bar steps aside while at least half of the real size choices or the order button is on screen.
    var watched = [];
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { entry.target.__inView = entry.intersectionRatio >= 0.5; });
      boxVisible = watched.some(function (el) { return el.__inView; });
      sync();
    }, {threshold:[0, 0.5, 1]});
    function watch() {
      watched.forEach(function (el) { observer.unobserve(el); });
      watched = [buy.querySelector('.sizes'), buy.querySelector('.buy-foot')].filter(Boolean);
      watched.forEach(function (el) { observer.observe(el); });
    }
    // app.js re-renders the order box when the size changes.
    var mutations = new MutationObserver(function () { watch(); sync(); });
    mutations.observe(buy, {childList:true, subtree:true, characterData:true});
    phone.addEventListener('change', sync);
    watch();
    sync();
    disposeBar = function () {
      observer.disconnect();
      mutations.disconnect();
      phone.removeEventListener('change', sync);
      document.body.classList.remove('has-buy-bar');
    };
  });
})();

// Order form: the client taps sizes, sets quantities and sends one WhatsApp message. Only the chosen sizes are kept in
// this browser; the name, phone, address and notes live in memory for the visit and go nowhere but the message.
(function () {
  var KEY = 'axiom-design-order', MAX = 99;
  var details = {name:'', phone:'', address:'', notes:'', ruo:false};
  var order = {};
  try { order = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  function known() {
    var skus = {};
    window.__DATA.products.forEach(function (p) { if (p.kind === 'peptide') p.variants.forEach(function (v) { skus[v.sku] = true; }); });
    return skus;
  }
  var skus = known();
  Object.keys(order).forEach(function (sku) {
    var n = Math.floor(Number(order[sku]));
    if (!skus[sku] || !(n > 0)) delete order[sku]; else order[sku] = Math.min(n, MAX);
  });
  function store() { try { localStorage.setItem(KEY, JSON.stringify(order)); } catch (e) {} }
  function total() { return Object.keys(order).reduce(function (n, sku) { return n + order[sku]; }, 0); }
  function set(sku, n) {
    if (!skus[sku]) return;
    if (n > 0) order[sku] = Math.min(n, MAX); else delete order[sku];
    store();
  }
  function badge() {
    document.querySelectorAll('[data-order-count]').forEach(function (el) { el.textContent = total() || ''; });
  }
  badge();
  // "Order on WhatsApp" on a product page (and "Order" in the compound guide) lands here with the size, added once.
  function takeAdded() {
    var m = location.hash.match(/^#\/order\?add=([a-z0-9-]+)$/i);
    if (!m) return false;
    if (!order[m[1]]) set(m[1], 1);
    try { history.replaceState(null, '', '#/order'); } catch (e) {}
    return true;
  }
  var dispose = function () {};
  window.addEventListener('axiom:route', function (event) {
    dispose();
    dispose = function () {};
    if (event.detail.key === 'order') {
      var added = takeAdded();
      mount();
      // Someone who just chose a size sees their order, not the top of the list.
      if (added) document.querySelector('.of-order').scrollIntoView({behavior:'instant'});
    }
    badge();
  });

  function mount() {
    var form = document.querySelector('.of-order'), list = document.querySelector('.of-list');
    var lines = form.querySelector('.of-lines'), empty = form.querySelector('.of-empty'), clear = form.querySelector('[data-of-clear]');
    var confirm = form.querySelector('.of-confirm'), ruo = form.querySelector('#of-ruo'), status = form.querySelector('.of-status');
    var sizes = Array.from(list.querySelectorAll('.of-size'));
    var tried = false;

    // ---------- what is chosen ----------
    function chosen() { return sizes.filter(function (el) { return order[el.dataset.sku]; }); }
    function needsConfirm() { return chosen().length > 0; }
    function paintSize(el) {
      var n = order[el.dataset.sku] || 0, count = el.querySelector('.of-n');
      el.classList.toggle('on', n > 0);
      el.querySelector('.of-pick').setAttribute('aria-pressed', String(n > 0));
      el.querySelectorAll('.of-step').forEach(function (b) { b.hidden = !n; });
      count.hidden = !n;
      count.textContent = n ? '× ' + n : '';
    }
    function lineFor(el) {
      var li = document.createElement('li'), name = document.createElement('span'), step = document.createElement('span');
      li.dataset.sku = el.dataset.sku;
      name.className = 'of-line';
      name.textContent = el.dataset.line;
      step.className = 'of-stepper';
      [['-1', '−', 'One fewer '], ['', '', ''], ['1', '+', 'One more ']].forEach(function (part) {
        var b = document.createElement(part[0] ? 'button' : 'b');
        if (part[0]) { b.type = 'button'; b.className = 'of-step'; b.dataset.step = part[0]; b.textContent = part[1]; b.setAttribute('aria-label', part[2] + el.dataset.line); }
        step.appendChild(b);
      });
      li.appendChild(name);
      li.appendChild(step);
      return li;
    }
    // Lines update in place so the stepper being tapped keeps its focus.
    function paint() {
      var picked = chosen(), have = {};
      Array.from(lines.children).forEach(function (li) { if (order[li.dataset.sku]) have[li.dataset.sku] = li; else li.remove(); });
      picked.forEach(function (el, i) {
        var li = have[el.dataset.sku] || lineFor(el);
        li.querySelector('b').textContent = order[el.dataset.sku];
        if (lines.children[i] !== li) lines.insertBefore(li, lines.children[i] || null);
      });
      sizes.forEach(paintSize);
      empty.hidden = picked.length > 0;
      clear.hidden = !picked.length;
      confirm.hidden = !needsConfirm();
      badge();
      syncBar();
      if (tried) validate();
    }
    function change(sku, n) { status.textContent = ''; set(sku, n); paint(); }

    list.addEventListener('click', function (event) {
      var size = event.target.closest('.of-size'), button = event.target.closest('button');
      if (!size || !button) return;
      var sku = size.dataset.sku, n = order[sku] || 0;
      if (button.dataset.step) change(sku, n + Number(button.dataset.step)); else change(sku, n ? 0 : 1);
      // A stepper that has just disappeared hands its focus to the size it belonged to.
      if (button.hidden) size.querySelector('.of-pick').focus();
    });
    lines.addEventListener('click', function (event) {
      var button = event.target.closest('.of-step'), li = event.target.closest('li');
      if (!button) return;
      var next = li.nextElementSibling || li.previousElementSibling;
      change(li.dataset.sku, (order[li.dataset.sku] || 0) + Number(button.dataset.step));
      if (!li.isConnected) (next && next.isConnected ? next.querySelector('.of-step') : form.querySelector('#of-name')).focus();
    });
    clear.addEventListener('click', function () {
      order = {};
      store();
      status.textContent = '';
      paint();
      list.querySelector('#of-q').focus();
    });

    // ---------- finding a compound ----------
    var query = list.querySelector('#of-q'), filter = '';
    function find() {
      var words = query.value.toLowerCase().split(/\s+/).filter(Boolean), any = false;
      list.querySelectorAll('.of-group').forEach(function (group) {
        var shown = 0;
        group.querySelectorAll('.of-row').forEach(function (row) {
          var ok = (!filter || group.dataset.group === filter) && words.every(function (w) { return row.dataset.find.indexOf(w) >= 0; });
          row.hidden = !ok;
          if (ok) shown++;
        });
        group.hidden = !shown;
        if (shown) any = true;
      });
      list.querySelector('.of-none').hidden = any;
    }
    function setFilter(value) {
      filter = value;
      list.querySelectorAll('[data-of-filter]').forEach(function (chip) {
        var on = chip.dataset.ofFilter === filter;
        chip.classList.toggle('on', on);
        chip.setAttribute('aria-pressed', String(on));
      });
      find();
    }
    query.addEventListener('input', find);
    list.addEventListener('click', function (event) {
      var chip = event.target.closest('[data-of-filter]');
      if (chip) setFilter(chip.dataset.ofFilter);
      if (event.target.closest('[data-of-reset]')) { query.value = ''; setFilter(''); query.focus(); }
    });

    // ---------- details ----------
    ['name', 'phone', 'address', 'notes'].forEach(function (key) {
      var input = form.elements[key];
      input.value = details[key];
      input.addEventListener('input', function () { details[key] = input.value; if (tried) validate(); });
    });
    ruo.checked = details.ruo;
    ruo.addEventListener('change', function () { details.ruo = ruo.checked; if (tried) validate(); });

    function problem(id, control, text) {
      var el = form.querySelector('#of-err-' + id);
      el.textContent = text;
      el.hidden = !text;
      if (control) control.setAttribute('aria-invalid', String(!!text));
      return text ? (control || query) : null;
    }
    function validate() {
      return [problem('lines', null, chosen().length ? '' : 'Choose at least one size.'),
              problem('name', form.elements.name, details.name.trim() ? '' : 'Add your name.'),
              problem('ruo', ruo, !needsConfirm() || details.ruo ? '' : 'Confirm the order is for research use only.')].filter(Boolean);
    }
    // What the client chose and typed is bold in the chat: WhatsApp reads *text* as bold.
    function bold(text) { return '*' + text.replace(/\*/g, '') + '*'; }
    function message() {
      var text = ['Hello AXIOM, I would like to order:', ''];
      chosen().forEach(function (el, i) { text.push((i + 1) + '. ' + bold(el.dataset.line + ' × ' + order[el.dataset.sku])); });
      text.push('');
      [['Name', 'name'], ['Phone', 'phone'], ['Address', 'address'], ['Notes', 'notes']].forEach(function (d) {
        var value = details[d[1]].trim().replace(/\s*\n\s*/g, ', ');
        if (value) text.push(d[0] + ': ' + bold(value));
      });
      if (needsConfirm()) text.push('', 'I confirm this order is for research use only.');
      return text.join('\n');
    }
    function ready() {
      tried = true;
      var problems = validate();
      if (!problems.length) return true;
      problems[0].focus();
      return false;
    }
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!ready()) return;
      var link = document.createElement('a');
      link.href = 'https://wa.me/' + form.dataset.whatsapp + '?text=' + encodeURIComponent(message());
      link.target = '_blank';
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      link.remove();
      status.textContent = 'WhatsApp is opening with your order. Press send there to place it.';
    });
    form.querySelector('[data-of-copy]').addEventListener('click', function () {
      if (!ready()) return;
      var text = message();
      function failed() { status.textContent = 'This browser did not allow copying. Use Send on WhatsApp.'; }
      if (!navigator.clipboard || !navigator.clipboard.writeText) { failed(); return; }
      navigator.clipboard.writeText(text).then(function () { status.textContent = 'Copied. Paste it into your chat with AXIOM.'; }, failed);
    });

    // ---------- phones: a bar that leads to the order while it is below the list ----------
    var bar = document.createElement('div');
    bar.className = 'buy-bar of-bar is-off';
    bar.innerHTML = '<div class="bb-info"><span class="bb-size">Your order</span><span class="bb-name"></span></div><button type="button" class="bb-add">Review</button>';
    document.querySelector('#main').appendChild(bar);
    var phone = window.matchMedia('(max-width: 700px)'), inView = false;
    function syncBar() {
      var n = total(), show = phone.matches && n > 0 && !inView;
      bar.querySelector('.bb-name').textContent = n + (n === 1 ? ' item' : ' items');
      bar.classList.toggle('is-off', !show);
      bar.setAttribute('aria-hidden', String(!show));
      bar.querySelector('.bb-add').tabIndex = show ? 0 : -1;
      document.body.classList.toggle('has-buy-bar', phone.matches && n > 0);
    }
    bar.querySelector('.bb-add').addEventListener('click', function () {
      form.setAttribute('tabindex', '-1');
      form.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
      form.focus({preventScroll:true});
    });
    var observer = new IntersectionObserver(function (entries) { inView = entries[0].isIntersecting; syncBar(); }, {rootMargin:'0px 0px -25% 0px'});
    observer.observe(form);
    phone.addEventListener('change', syncBar);
    dispose = function () {
      observer.disconnect();
      phone.removeEventListener('change', syncBar);
      document.body.classList.remove('has-buy-bar');
    };
    paint();
  }
})();
