/*
 * ALYSIA — asosiy skript.
 * Til (UZ/EN/ZH), kunduzgi/keçki rejim, mahsulotlarni çiqariş, filtrlar,
 * savatça (localStorage), rasmiylaştiriş va buyurtma holati.
 * Heçqanday kutubxona kerak emas.
 */
(function () {
  'use strict';

  var SHOP = window.ALYSIA_SHOP, I18N = window.ALYSIA_I18N, CFG = window.ALYSIA_CONFIG || {};
  var KEYS = { cart: 'alysia-cart', promo: 'alysia-promo', lang: 'alysia-lang', theme: 'alysia-theme', wish: 'alysia-wish', orders: 'alysia-orders' };

  /* ------------------------------------------------------------------ utils */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage band */ } }
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function param(name) { return new URLSearchParams(location.search).get(name); }
  var page = document.body.getAttribute('data-page') || '';

  /* ------------------------------------------------------------------- i18n */
  var lang = store.get(KEYS.lang, null) || CFG.defaultLang || 'uz';
  if (I18N.langs.indexOf(lang) < 0) lang = 'uz';
  function li() { return I18N.langs.indexOf(lang); }
  function loc(arr) { return arr ? (arr[li()] || arr[0]) : ''; }
  function money(n) {
    var s = Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return s + ' ' + I18N.currency[lang];
  }
  function t(key, vars) {
    var row = I18N.t[key];
    var s = row ? (row[li()] || row[0]) : key;
    var all = { free: money(SHOP.settings.freeDeliveryFrom), fee: money(SHOP.settings.deliveryFee) };
    for (var k in vars) all[k] = vars[k];
    return s.replace(/\{(\w+)\}/g, function (m, k) { return k in all ? all[k] : m; });
  }
  function variantLabel(p) { return p && p.vol ? loc(p.vol) : ''; }
  function metaLine(p) { return p.brand + (p.code && p.code !== p.brand ? ' · ' + p.code : ''); }

  function applyI18n(root) {
    root = root || document;
    $$('[data-i18n]', root).forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-html]', root).forEach(function (el) { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    $$('[data-i18n-ph]', root).forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph'))); });
    $$('[data-i18n-aria]', root).forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    $$('[data-i18n-min]', root).forEach(function (el) { el.textContent = t('g.min', { n: el.getAttribute('data-i18n-min') }); });
    $$('[data-i18n-content]', root).forEach(function (el) { el.setAttribute('content', t(el.getAttribute('data-i18n-content'))); });
  }

  function setTitle(text) { document.title = text + ' — ALYSIA'; }

  function setLang(next) {
    if (I18N.langs.indexOf(next) < 0) return;
    lang = next; store.set(KEYS.lang, lang);
    document.documentElement.lang = I18N.htmlLang[lang];
    document.documentElement.setAttribute('data-lang', lang);
    $$('[data-set-lang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-set-lang') === lang)); });
    applyI18n();
    var tk = document.body.getAttribute('data-title');
    if (tk) { if (tk === 'home.title') document.title = t(tk); else setTitle(t(tk)); }
    updateThemeLabel();
    renderAll();
  }

  /* ------------------------------------------------------------------ theme */
  function currentTheme() { return document.documentElement.getAttribute('data-theme') || 'light'; }
  function setTheme(next) {
    document.documentElement.setAttribute('data-theme', next);
    store.set(KEYS.theme, next);
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', next === 'dark' ? '#0e1611' : '#f5f3ea');
    updateThemeLabel();
  }
  function updateThemeLabel() {
    $$('[data-theme-toggle]').forEach(function (b) {
      var label = t(currentTheme() === 'dark' ? 'theme.toLight' : 'theme.toDark');
      b.setAttribute('aria-label', label); b.setAttribute('title', label);
    });
  }
  // Tizim rejimi özgarsa va foydalanuvçi özi tanlamagan bölsa — kuzatamiz
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onMq = function (e) { if (!store.get(KEYS.theme, null)) { document.documentElement.setAttribute('data-theme', e.matches ? 'dark' : 'light'); updateThemeLabel(); } };
    if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);
  }

  /* ----------------------------------------------------------------- toasts */
  function toast(msg) {
    var box = $('.toasts'); if (!box) return;
    var el = document.createElement('div');
    el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = msg;
    box.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('is-in'); });
    setTimeout(function () { el.classList.remove('is-in'); setTimeout(function () { el.remove(); }, 300); }, 3200);
  }

  /* ---------------------------------------------------------------- icons */
  var ICON = {
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>',
    drop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3s6 6.2 6 10a6 6 0 0 1-12 0c0-3.8 6-10 6-10Z"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.5-7-9.2A4 4 0 0 1 12 8a4 4 0 0 1 7 2.8C19 15.5 12 20 12 20Z"/></svg>',
    minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>'
  };
  function img(p) { return p.thumb || p.img; }

  /* ---------------------------------------------------------- product card */
  function badgeHTML(p) {
    if (!p.badge) return '';
    var cls = { sale: 'badge--sale', low: 'badge--low', new: 'badge--new' }[p.badge] || 'badge--new';
    return '<span class="badge ' + cls + '">' + esc(t('badge.' + p.badge)) + '</span>';
  }
  function priceHTML(v, extraCls) {
    return '<span class="price' + (v.was ? ' price--sale' : '') + (extraCls ? ' ' + extraCls : '') + '"><span class="price__now num">' + money(v.price) + '</span>' +
      (v.was ? '<span class="price__was num">' + money(v.was) + '</span>' : '') + '</span>';
  }
  function cardHTML(p, eager) {
    var name = loc(p.name), v = SHOP.variantOf(p), wished = wish().indexOf(p.id) >= 0;
    var href = 'product.html?id=' + encodeURIComponent(p.id);
    return '<article class="product" data-reveal><div class="product__top">' +
      '<a class="product__media" href="' + href + '" aria-label="' + esc(name) + '">' +
      '<img src="' + img(p) + '" alt="' + esc(name) + '" width="700" height="875" ' + (eager ? 'fetchpriority="high"' : 'loading="lazy"') + ' decoding="async" /></a>' +
      '<div class="product__flags">' + badgeHTML(p) + '</div>' +
      '<button class="product__wish" type="button" data-wish="' + p.id + '" aria-pressed="' + wished + '" aria-label="' + esc(t('p.wish') + ': ' + name) + '">' + ICON.heart + '</button>' +
      '<div class="product__quick"><button class="btn btn--primary btn--sm btn--block" type="button" data-add="' + p.id + '" data-v="' + v.index + '">' + esc(t('p.add')) + '</button></div></div>' +
      '<div class="product__body">' +
      '<a href="' + href + '"><h3 class="product__name">' + esc(name) + '</h3></a>' +
      '<p class="product__latin">' + esc(metaLine(p)) + '</p>' +
      (p.vol ? '<div class="caremeta"><span>' + ICON.drop + esc(loc(p.vol)) + '</span></div>' : '') +
      '<div class="product__foot">' + priceHTML(v) + '</div>' +
      '</div></article>';
  }

  function renderGrids() {
    $$('[data-products]').forEach(function (grid) {
      var ids = grid.getAttribute('data-products').split(',');
      grid.innerHTML = ids.map(function (id, i) { var p = SHOP.byId(id.trim()); return p ? cardHTML(p, i < 2) : ''; }).join('');
    });
    $$('[data-cat-count]').forEach(function (el) { el.textContent = (SHOP.categories[el.getAttribute('data-cat-count')] || []).length; });
    reveal();
  }

  /* ------------------------------------------------------------------- shop */
  var shopState = { tags: [], sort: 'featured', q: '', cat: '' };
  function initShop() {
    var grid = $('[data-product-grid]'); if (!grid) return;
    shopState.q = (param('q') || '').trim();
    shopState.cat = param('cat') || '';
    var tag = param('tag'); if (tag) shopState.tags = [tag];
    $$('[data-filter-check]').forEach(function (c) {
      var count = SHOP.products.filter(function (p) { return p.tags.indexOf(c.getAttribute('data-filter-check')) >= 0; }).length;
      var cnt = c.parentNode.querySelector('.count'); if (cnt) cnt.textContent = count;
    });
  }
  function renderShop() {
    var grid = $('[data-product-grid]'); if (!grid) return;
    var q = shopState.q.toLowerCase();
    var catIds = shopState.cat ? SHOP.categories[shopState.cat] || [] : null;
    var list = SHOP.products.filter(function (p) {
      if (catIds && catIds.indexOf(p.id) < 0) return false;
      // Brend filtrlari bir-biri bilan "yoki", qolganlari "va" bilan birlashadi
      var brands = shopState.tags.filter(function (x) { return x.indexOf('brand-') === 0; });
      if (brands.length && !brands.some(function (x) { return p.tags.indexOf(x) >= 0; })) return false;
      for (var i = 0; i < shopState.tags.length; i++) if (shopState.tags[i].indexOf('brand-') !== 0 && p.tags.indexOf(shopState.tags[i]) < 0) return false;
      if (q) { var hay = (p.name.join(' ') + ' ' + p.brand + ' ' + p.code + ' ' + p.id).toLowerCase(); if (hay.indexOf(q) < 0) return false; }
      return true;
    });
    var price = function (p) { return SHOP.variantOf(p).price; };
    if (shopState.sort === 'price-asc') list.sort(function (a, b) { return price(a) - price(b); });
    else if (shopState.sort === 'price-desc') list.sort(function (a, b) { return price(b) - price(a); });
    else if (shopState.sort === 'name') list.sort(function (a, b) { return loc(a.name).localeCompare(loc(b.name), I18N.htmlLang[lang]); });
    grid.innerHTML = list.map(function (p, i) { return cardHTML(p, i < 3); }).join('');
    $('[data-result-count]').textContent = list.length;
    $('[data-no-results]').hidden = list.length > 0;
    grid.hidden = list.length === 0;
    $$('[data-filter-check]').forEach(function (c) { c.checked = shopState.tags.indexOf(c.getAttribute('data-filter-check')) >= 0; });
    $$('[data-filter]').forEach(function (c) { c.setAttribute('aria-pressed', String(shopState.tags.indexOf(c.getAttribute('data-filter')) >= 0)); });
    var sel = $('[data-sort]'); if (sel) sel.value = shopState.sort;
    var info = $('[data-search-info]');
    if (info) {
      var parts = [];
      if (shopState.q) parts.push(t('shop.searchFor', { q: shopState.q }));
      if (shopState.cat) parts.push(t('cat.' + shopState.cat));
      info.textContent = parts.join(' · ');
      info.hidden = !parts.length;
    }
    reveal();
  }
  function toggleTag(tag, on) {
    var i = shopState.tags.indexOf(tag);
    if (on === undefined) on = i < 0;
    if (on && i < 0) shopState.tags.push(tag);
    if (!on && i >= 0) shopState.tags.splice(i, 1);
    renderShop();
  }

  /* -------------------------------------------------------- product page */
  var pdp = { p: null, v: 0, qty: 1, img: 0 };
  function initPdp() {
    if (!$('[data-pdp]')) return;
    pdp.p = SHOP.byId(param('id')) || SHOP.products[0];
    pdp.v = SHOP.variantOf(pdp.p).index;
  }
  function renderPdp() {
    var root = $('[data-pdp]'); if (!root || !pdp.p) return;
    var p = pdp.p, name = loc(p.name), v = SHOP.variantOf(p, pdp.v);
    setTitle(name);
    var shots = p.gallery.map(function (g, i) { return { key: i ? 'pdp.gallery.more' : 'pdp.gallery.main', src: g.src, thumb: g.thumb }; });
    var cur = shots[pdp.img] || shots[0];
    $('[data-crumb-name]').textContent = name;
    var save = v.was ? Math.round((1 - v.price / v.was) * 100) : 0;
    root.innerHTML =
      '<div class="gallery">' +
        '<div class="gallery__main"><img data-gallery-main src="' + cur.src + '" alt="' + esc(name) + '" width="1000" height="1000" fetchpriority="high" decoding="async" /></div>' +
        (shots.length > 1 ? '<div class="gallery__thumbs">' + shots.map(function (s, i) {
          return '<button class="gallery__thumb" type="button" data-thumb="' + i + '" aria-current="' + (i === pdp.img) + '" aria-label="' + esc(t(s.key)) + '"><img src="' + s.thumb + '" alt="" width="240" height="240" loading="lazy" /></button>';
        }).join('') + '</div>' : '') +
      '</div>' +
      '<div class="pdp__info">' +
        '<div class="pdp__badges">' + badgeHTML(p) + '<span class="badge badge--stock"><span class="dot"></span>' + esc(t('badge.stock')) + '</span></div>' +
        '<div><h1>' + esc(name) + '</h1><p class="product__latin pdp__latin">' + esc(metaLine(p)) + '</p></div>' +
        '<div class="pdp__price">' + priceHTML(v) + (save ? '<span class="badge badge--sale">' + esc(t('pdp.save', { n: save })) + '</span>' : '') + '</div>' +
        '<p class="lede pdp__desc">' + esc(loc(p.desc)) + '</p>' +
        (p.variants.length > 1 ? '<div><p class="label" style="margin-bottom:var(--s-3)">' + esc(t('pdp.pot')) + '</p><div class="variants" role="group" aria-label="' + esc(t('pdp.pot')) + '">' +
          p.variants.map(function (vv, i) {
            return '<button class="variant" type="button" data-variant="' + i + '" aria-pressed="' + (i === v.index) + '">' + vv.size + '&nbsp;' + esc(t('unit.cm')) + '<small class="num">' + money(vv.price) + '</small></button>';
          }).join('') + '</div></div>' : '<p class="label">' + esc(variantLabel(p)) + '</p>') +
        '<div class="pdp__buy">' +
          '<div class="qty"><button type="button" data-pdp-qty="-1" aria-label="' + esc(t('cart.dec')) + '">' + ICON.minus + '</button>' +
          '<input type="number" min="1" max="99" value="' + pdp.qty + '" data-pdp-qty-input aria-label="' + esc(t('cart.qty')) + '" />' +
          '<button type="button" data-pdp-qty="1" aria-label="' + esc(t('cart.inc')) + '">' + ICON.plus + '</button></div>' +
          '<button class="btn btn--primary pdp__add" type="button" data-add="' + p.id + '" data-v="' + v.index + '" data-from-pdp>' + esc(t('p.add')) + ' · <span class="num">' + money(v.price * pdp.qty) + '</span></button>' +
        '</div>' +
        '<p class="label">' + esc(t('pdp.note')) + '</p>' +
        '<dl class="specs">' +
          spec('spec.brand', p.brand) + (p.code && p.code !== p.brand ? spec('spec.code', p.code) : '') +
          (p.vol ? spec('spec.volume', loc(p.vol)) : '') + spec('spec.type', t('cat.' + p.cat)) +
        '</dl>' +
        accHTML() +
      '</div>';
    var rel = $('[data-related]');
    if (rel) {
      var same = SHOP.products.filter(function (x) { return x.id !== p.id && x.cat === p.cat; });
      var rest = SHOP.products.filter(function (x) { return x.id !== p.id && x.cat !== p.cat; });
      var others = same.concat(rest);
      var start = same.length >= 4 ? Math.max(0, same.indexOf(p) + 1) % same.length : 0;
      rel.innerHTML = (same.length >= 4 ? same.concat(same) : others).slice(start, start + 4).map(function (x) { return cardHTML(x); }).join('');
    }
    reveal();
  }
  function spec(k, v) { return '<div class="specs__row"><dt>' + esc(t(k)) + '</dt><dd>' + esc(v) + '</dd></div>'; }
  var accOpen = { 1: true };
  function accHTML() {
    var items = [['acc.arrives', 'acc.arrivesText'], ['acc.delivery', 'acc.deliveryText'], ['acc.guarantee', 'acc.guaranteeText']];
    return '<div class="acc">' + items.map(function (it, i) {
      var n = i + 1, open = !!accOpen[n];
      return '<div class="acc__item"><button class="acc__btn" type="button" data-acc="' + n + '" aria-expanded="' + open + '" aria-controls="acc-' + n + '">' + esc(t(it[0])) + ICON.plus + '</button>' +
        '<div class="acc__panel" id="acc-' + n + '"' + (open ? '' : ' hidden') + '>' + esc(t(it[1])) + '</div></div>';
    }).join('') + '</div>';
  }

  /* -------------------------------------------------------- gallery page */
  var galState = { brand: '', open: -1, list: [] };
  function galItems() {
    var out = [];
    SHOP.products.forEach(function (p) {
      p.gallery.forEach(function (g) { out.push({ p: p, src: g.src, thumb: g.thumb }); });
    });
    return out;
  }
  function renderGallery() {
    var root = $('[data-gallery-grid]'); if (!root) return;
    var all = galItems();
    galState.list = all.filter(function (it) { return !galState.brand || it.p.brand === galState.brand; });
    var brands = [];
    all.forEach(function (it) { if (brands.indexOf(it.p.brand) < 0) brands.push(it.p.brand); });
    var chips = $('[data-gallery-chips]');
    if (chips) chips.innerHTML = [''].concat(brands).map(function (b) {
      var n = b ? all.filter(function (it) { return it.p.brand === b; }).length : all.length;
      return '<button class="chip" type="button" data-gal-brand="' + esc(b) + '" aria-pressed="' + (galState.brand === b) + '">' + esc(b || t('gal.all')) + ' <span class="num">' + n + '</span></button>';
    }).join('');
    root.innerHTML = galState.list.map(function (it, i) {
      var name = loc(it.p.name);
      return '<figure class="gal__item" data-reveal><button type="button" class="gal__btn" data-gal-open="' + i + '" aria-label="' + esc(name) + '">' +
        '<img src="' + it.thumb + '" alt="' + esc(name) + '" loading="' + (i < 6 ? 'eager' : 'lazy') + '" decoding="async" /></button>' +
        '<figcaption><span class="gal__code">' + esc(metaLine(it.p)) + '</span><a href="product.html?id=' + encodeURIComponent(it.p.id) + '">' + esc(name) + '</a></figcaption></figure>';
    }).join('');
    var c = $('[data-gallery-count]'); if (c) c.textContent = galState.list.length;
    renderLightbox();
    reveal();
  }
  function renderLightbox() {
    var box = $('[data-lightbox]'); if (!box) return;
    var it = galState.list[galState.open];
    if (!it) { box.hidden = true; document.body.classList.remove('no-scroll'); return; }
    var name = loc(it.p.name), v = SHOP.variantOf(it.p);
    box.hidden = false; document.body.classList.add('no-scroll');
    $('[data-lb-img]', box).src = it.src;
    $('[data-lb-img]', box).alt = name;
    $('[data-lb-cap]', box).innerHTML = '<span class="gal__code">' + esc(metaLine(it.p)) + ' · ' + (galState.open + 1) + ' / ' + galState.list.length + '</span>' +
      '<strong>' + esc(name) + '</strong>' +
      '<span class="lb__actions"><a class="btn btn--ghost btn--sm" href="product.html?id=' + encodeURIComponent(it.p.id) + '">' + esc(t('gal.view')) + '</a>' +
      '<button class="btn btn--primary btn--sm" type="button" data-add="' + it.p.id + '" data-v="' + v.index + '">' + esc(t('p.add')) + ' · ' + money(v.price) + '</button></span>';
  }
  function galStep(d) {
    if (galState.open < 0) return;
    galState.open = (galState.open + d + galState.list.length) % galState.list.length;
    renderLightbox();
  }
  document.addEventListener('click', function (e) {
    var el;
    if (e.target.closest('[data-lightbox] [data-add]')) { galState.open = -1; renderLightbox(); return; }
    if ((el = e.target.closest('[data-gal-brand]'))) { galState.brand = el.getAttribute('data-gal-brand'); galState.open = -1; renderGallery(); return; }
    if ((el = e.target.closest('[data-gal-open]'))) { galState.open = Number(el.getAttribute('data-gal-open')); renderLightbox(); $('[data-lb-close]').focus(); return; }
    if (e.target.closest('[data-lb-close]') || e.target.matches('[data-lightbox]')) { galState.open = -1; renderLightbox(); return; }
    if ((el = e.target.closest('[data-lb-step]'))) { galStep(Number(el.getAttribute('data-lb-step'))); return; }
  });
  document.addEventListener('keydown', function (e) {
    if (galState.open < 0) return;
    if (e.key === 'Escape') { galState.open = -1; renderLightbox(); }
    else if (e.key === 'ArrowRight') galStep(1);
    else if (e.key === 'ArrowLeft') galStep(-1);
  });

  /* ------------------------------------------------------------------- cart */
  function cart() { return store.get(KEYS.cart, []).filter(function (l) { return SHOP.byId(l.id); }); }
  function saveCart(lines) { store.set(KEYS.cart, lines); renderCart(); }
  function promo() { return store.get(KEYS.promo, ''); }
  function wish() { return store.get(KEYS.wish, []); }
  function totals(opts) { var o = { promo: promo() }; for (var k in opts) o[k] = opts[k]; return SHOP.computeTotals(cart(), o); }

  function addToCart(id, v, qty) {
    var lines = cart(), p = SHOP.byId(id); if (!p) return;
    v = SHOP.variantOf(p, v).index;
    var found = lines.filter(function (l) { return l.id === id && Number(l.v) === v; })[0];
    if (found) found.qty = Math.min(99, found.qty + qty); else lines.push({ id: id, v: v, qty: qty });
    saveCart(lines);
    toast(t('toast.added', { name: loc(p.name) }));
    var count = $('[data-cart-count]');
    if (count) { count.classList.remove('bump'); void count.offsetWidth; count.classList.add('bump'); }
  }
  function setQty(i, qty) {
    var lines = cart(); if (!lines[i]) return;
    qty = parseInt(qty, 10);
    if (!qty || qty < 1) { lines.splice(i, 1); toast(t('toast.removed')); }
    else lines[i].qty = Math.min(99, qty);
    saveCart(lines);
  }

  function lineHTML(l, i, compact) {
    var p = SHOP.byId(l.id), v = SHOP.variantOf(p, l.v), name = loc(p.name);
    return '<div class="line' + (compact ? ' line--compact' : '') + '">' +
      '<a class="line__img" href="product.html?id=' + p.id + '"><img src="' + img(p) + '" alt="" width="200" height="200" loading="lazy" /></a>' +
      '<div class="line__body">' +
        '<div class="line__top"><a class="line__name" href="product.html?id=' + p.id + '">' + esc(name) + '</a><span class="num line__sum">' + money(v.price * l.qty) + '</span></div>' +
        '<p class="line__meta">' + (p.vol ? esc(variantLabel(p)) + ' · ' : '') + '<span class="num">' + money(v.price) + '</span></p>' +
        '<div class="line__ctrl"><div class="qty qty--sm">' +
          '<button type="button" data-line-qty="' + i + '" data-delta="-1" aria-label="' + esc(t('cart.dec')) + '">' + ICON.minus + '</button>' +
          '<input type="number" min="1" max="99" value="' + l.qty + '" data-line-input="' + i + '" aria-label="' + esc(t('cart.qty') + ': ' + name) + '" />' +
          '<button type="button" data-line-qty="' + i + '" data-delta="1" aria-label="' + esc(t('cart.inc')) + '">' + ICON.plus + '</button></div>' +
          '<button class="line__remove" type="button" data-line-remove="' + i + '">' + ICON.trash + '<span>' + esc(t('cart.remove')) + '</span></button>' +
        '</div>' +
      '</div></div>';
  }

  function renderCart() {
    var lines = cart(), tt = totals(), filled = lines.length > 0;
    $$('[data-cart-count]').forEach(function (el) { el.textContent = tt.count; el.hidden = !tt.count; });
    $$('[data-cart-empty]').forEach(function (el) { el.hidden = filled; });
    $$('[data-cart-filled]').forEach(function (el) { el.hidden = !filled; });
    $$('[data-cart-lines]').forEach(function (el) {
      var compact = el.getAttribute('data-cart-lines') === 'drawer';
      el.innerHTML = lines.map(function (l, i) { return lineHTML(l, i, compact); }).join('');
    });
    $$('[data-cart-subtotal]').forEach(function (el) { el.textContent = money(tt.subtotal); });
    $$('[data-cart-delivery]').forEach(function (el) { el.textContent = tt.delivery ? money(tt.delivery) : t('cart.free'); });
    $$('[data-cart-total]').forEach(function (el) { el.textContent = money(tt.total); });
    $$('[data-cart-discount]').forEach(function (el) { el.textContent = '−' + money(tt.discount); });
    $$('[data-discount-row]').forEach(function (el) { el.hidden = !tt.discount; });
    $$('[data-cart-progress]').forEach(function (el) {
      var pct = Math.min(100, Math.round((1 - tt.toFree / SHOP.settings.freeDeliveryFrom) * 100));
      el.querySelector('[data-progress-text]').textContent = tt.toFree ? t('cart.toFree', { sum: money(tt.toFree) }) : t('cart.freeReached');
      el.querySelector('[data-progress-bar]').style.width = pct + '%';
    });
    var msg = $('[data-promo-msg]');
    if (msg) {
      var code = promo();
      var row = $('[data-promo-applied]');
      if (code && tt.promo) { msg.textContent = t('cart.promoOk', { code: tt.promo }); msg.className = 'promo-msg is-ok'; }
      else if (code && tt.promoError) { msg.textContent = t(tt.promoError === 'min' ? 'cart.promoMin' : 'cart.promoBad'); msg.className = 'promo-msg is-bad'; }
      else { msg.textContent = ''; msg.className = 'promo-msg'; }
      if (row) row.hidden = !code;
    }
    renderCheckoutSummary();
  }

  /* --------------------------------------------------------------- drawer */
  var lastFocus = null;
  function openDrawer() {
    var d = $('.drawer'); if (!d) return;
    lastFocus = document.activeElement;
    d.setAttribute('data-open', 'true'); $('.scrim').setAttribute('data-open', 'true');
    document.body.classList.add('no-scroll');
    setTimeout(function () { var c = d.querySelector('[data-action="close-drawer"]'); if (c) c.focus(); }, 50);
  }
  function closeDrawer() {
    var d = $('.drawer'); if (!d || d.getAttribute('data-open') !== 'true') return;
    d.setAttribute('data-open', 'false'); $('.scrim').setAttribute('data-open', 'false');
    document.body.classList.remove('no-scroll');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* -------------------------------------------------------------- checkout */
  function deliveryMethod() { var r = $('input[name="delivery"]:checked'); return r ? r.value : 'courier'; }
  function renderCheckoutSummary() {
    var box = $('[data-co-summary]'); if (!box) return;
    var lines = cart(), tt = totals({ delivery: deliveryMethod() });
    box.innerHTML = lines.map(function (l) {
      var p = SHOP.byId(l.id), v = SHOP.variantOf(p, l.v);
      return '<div class="mini"><img src="' + img(p) + '" alt="" width="56" height="56" loading="lazy" /><div><p class="mini__name">' + esc(loc(p.name)) + '</p><p class="mini__meta">' + esc(variantLabel(p)) + ' × ' + l.qty + '</p></div><span class="num">' + money(v.price * l.qty) + '</span></div>';
    }).join('');
    $$('[data-co-subtotal]').forEach(function (el) { el.textContent = money(tt.subtotal); });
    $$('[data-co-delivery]').forEach(function (el) { el.textContent = tt.delivery ? money(tt.delivery) : t('cart.free'); });
    $$('[data-co-discount]').forEach(function (el) { el.textContent = '−' + money(tt.discount); });
    $$('[data-co-discount-row]').forEach(function (el) { el.hidden = !tt.discount; });
    $$('[data-co-total]').forEach(function (el) { el.textContent = money(tt.total); });
    var btn = $('[data-co-submit]'); if (btn && !btn.disabled) btn.textContent = t('co.place', { sum: money(tt.total) });
    var form = $('[data-checkout]');
    if (form) {
      var pickup = deliveryMethod() === 'pickup';
      $$('[data-courier-only]', form).forEach(function (el) { el.hidden = pickup; $$('input,textarea', el).forEach(function (i) { i.required = !pickup && i.hasAttribute('data-req'); }); });
      $('[data-co-empty]').hidden = lines.length > 0;
      $('[data-co-form-wrap]').hidden = lines.length === 0;
    }
  }

  function normPhone(v) {
    var d = String(v).replace(/\D/g, '');
    if (d.length === 9) d = '998' + d;
    return /^998\d{9}$/.test(d) ? '+' + d : null;
  }
  // +998 XX XXX XX XX — "+998" prefiksi doim turadi, foydalanuvçi faqat 9 raqam kiritadi
  function formatPhoneInput(el) {
    var raw = el.value, rest;
    if (raw.indexOf('+998') === 0) rest = raw.slice(4).replace(/\D/g, '');
    else {
      rest = raw.replace(/\D/g, '');
      if (rest.indexOf('998') === 0 && rest.length > 9) rest = rest.slice(3); // nusxalab qöyilgan töliq raqam
    }
    rest = rest.slice(0, 9);
    var p = '+998';
    if (rest.length) p += ' ' + rest.slice(0, 2);
    if (rest.length > 2) p += ' ' + rest.slice(2, 5);
    if (rest.length > 5) p += ' ' + rest.slice(5, 7);
    if (rest.length > 7) p += ' ' + rest.slice(7, 9);
    el.value = p;
  }
  document.addEventListener('focusin', function (e) { if (e.target.matches('[data-phone]') && !e.target.value) e.target.value = '+998 '; });

  function submitCheckout(form) {
    var err = $('[data-co-error]', form); err.hidden = true;
    var lines = cart();
    if (!lines.length) { err.textContent = t('co.empty'); err.hidden = false; return; }
    $$('.is-invalid', form).forEach(function (el) { el.classList.remove('is-invalid'); });
    var bad = $$('input[required],textarea[required]', form).filter(function (el) {
      return el.type === 'checkbox' ? !el.checked : !el.value.trim();
    });
    var phoneEl = form.elements.phone, phone = normPhone(phoneEl.value);
    if (!phone && bad.indexOf(phoneEl) < 0) bad.push(phoneEl);
    if (bad.length) {
      bad.forEach(function (el) { (el.closest('.field') || el.closest('label') || el).classList.add('is-invalid'); });
      err.textContent = !phone && bad.length === 1 && bad[0] === phoneEl ? t('co.phoneBad') : t('co.required');
      err.hidden = false; bad[0].focus(); return;
    }
    var payload = {
      lines: lines.map(function (l) { return { id: l.id, v: l.v, qty: l.qty }; }),
      promo: promo(),
      lang: lang,
      customer: { name: form.elements.name.value.trim(), phone: phone, email: form.elements.email.value.trim() },
      delivery: { method: deliveryMethod(), city: form.elements.city.value.trim(), address: form.elements.address.value.trim() },
      comment: form.elements.comment.value.trim(),
      payment: (form.querySelector('input[name="payment"]:checked') || {}).value || 'cash'
    };
    var btn = $('[data-co-submit]', form);
    btn.disabled = true; btn.textContent = t('co.placing');

    var done = function (order, payUrl, demo) {
      var orders = store.get(KEYS.orders, {});
      orders[order.id] = { order: order, payUrl: payUrl || null, demo: !!demo };
      store.set(KEYS.orders, orders);
      store.set(KEYS.cart, []); store.set(KEYS.promo, '');
      if (payUrl) location.href = payUrl;
      else location.href = 'order.html?id=' + encodeURIComponent(order.id);
    };

    if (CFG.apiBase) {
      fetch(CFG.apiBase.replace(/\/$/, '') + '/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (res) { done(res.order, res.payUrl, false); })
        .catch(function () { btn.disabled = false; renderCheckoutSummary(); err.textContent = t('co.error'); err.hidden = false; });
    } else {
      // DEMO: server yöq — buyurtmani brauzerda saqlaymiz
      var tt = SHOP.computeTotals(payload.lines, { promo: payload.promo, delivery: payload.delivery.method });
      var order = {
        id: 'A' + String(Date.now()).slice(-8), createdAt: Date.now(),
        status: payload.payment === 'cash' ? 'new' : 'pending', payment: payload.payment,
        customer: payload.customer, delivery: payload.delivery, items: tt.items,
        subtotal: tt.subtotal, discount: tt.discount, deliveryFee: tt.delivery, total: tt.total
      };
      setTimeout(function () { done(order, null, true); }, 400);
    }
  }

  /* ---------------------------------------------------------- order page */
  var orderView = null;
  function initOrder() {
    var root = $('[data-order]'); if (!root) return;
    var id = param('id') || param('order_id');
    var local = store.get(KEYS.orders, {})[id];
    orderView = local || null;
    renderOrder();
    if (CFG.apiBase && id) {
      fetch(CFG.apiBase.replace(/\/$/, '') + '/orders/' + encodeURIComponent(id))
        .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
        .then(function (res) { orderView = { order: res.order, payUrl: res.payUrl, demo: false }; renderOrder(); })
        .catch(function () { /* local nusxa qoladi */ });
    }
  }
  function renderOrder() {
    var root = $('[data-order]'); if (!root) return;
    if (!orderView) { root.innerHTML = '<div class="empty"><h1>' + esc(t('ord.notFound')) + '</h1><a class="btn btn--primary" href="shop.html">' + esc(t('ord.back')) + '</a></div>'; return; }
    var o = orderView.order, method = o.payment === 'payme' ? 'Payme' : o.payment === 'click' ? 'Click' : '';
    setTitle(t('ord.title') + ' ' + o.id);
    root.innerHTML =
      '<div class="order">' +
        '<div class="order__icon" aria-hidden="true"><img src="assets/img/logo-emblem.png" alt="" width="219" height="160" /></div>' +
        '<h1>' + esc(t('ord.thanks')) + '</h1>' +
        '<dl class="specs order__facts">' +
          spec('ord.number', o.id) +
          '<div class="specs__row"><dt>' + esc(t('ord.status')) + '</dt><dd><span class="status status--' + esc(o.status) + '">' + esc(t('ord.st.' + o.status)) + '</span></dd></div>' +
          '<div class="specs__row"><dt>' + esc(t('cart.total')) + '</dt><dd class="num"><b>' + money(o.total) + '</b></dd></div>' +
        '</dl>' +
        '<div class="order__items">' + o.items.map(function (it) {
          var p = SHOP.byId(it.id); if (!p) return '';
          return '<div class="mini"><img src="' + img(p) + '" alt="" width="56" height="56" loading="lazy" /><div><p class="mini__name">' + esc(loc(p.name)) + '</p><p class="mini__meta">' + esc(variantLabel(p)) + ' × ' + it.qty + '</p></div><span class="num">' + money(it.sum) + '</span></div>';
        }).join('') + '</div>' +
        (o.status === 'pending' && orderView.payUrl ? '<a class="btn btn--ochre btn--block" href="' + esc(orderView.payUrl) + '">' + esc(t('ord.payNow', { method: method })) + '</a>' : '') +
        '<p class="muted">' + esc(t('ord.call')) + '</p>' +
        (orderView.demo ? '<p class="notice">' + esc(t('ord.demo')) + '</p>' : '') +
        '<a class="btn btn--ghost" href="shop.html">' + esc(t('ord.back')) + '</a>' +
      '</div>';
  }

  /* --------------------------------------------------------------- reveal */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -40px 0px' }) : null;
  function reveal() {
    $$('[data-reveal]:not(.is-in)').forEach(function (el) { if (io) io.observe(el); else el.classList.add('is-in'); });
  }

  function renderAll() { renderGrids(); renderShop(); renderPdp(); renderGallery(); renderCart(); renderOrder(); }

  /* --------------------------------------------------------------- events */
  document.addEventListener('click', function (e) {
    var el;
    if ((el = e.target.closest('[data-set-lang]'))) { setLang(el.getAttribute('data-set-lang')); return; }
    if ((el = e.target.closest('[data-theme-toggle]'))) { setTheme(currentTheme() === 'dark' ? 'light' : 'dark'); return; }
    if ((el = e.target.closest('[data-add]'))) {
      var qty = el.hasAttribute('data-from-pdp') ? pdp.qty : 1;
      addToCart(el.getAttribute('data-add'), el.getAttribute('data-v'), qty);
      openDrawer(); return;
    }
    if ((el = e.target.closest('[data-action="open-drawer"]'))) { openDrawer(); return; }
    if ((el = e.target.closest('[data-action="close-drawer"]')) || e.target.classList.contains('scrim')) { closeDrawer(); return; }
    if ((el = e.target.closest('[data-line-qty]'))) {
      var i = Number(el.getAttribute('data-line-qty')), l = cart()[i];
      if (l) setQty(i, l.qty + Number(el.getAttribute('data-delta')));
      return;
    }
    if ((el = e.target.closest('[data-line-remove]'))) { setQty(Number(el.getAttribute('data-line-remove')), 0); return; }
    if ((el = e.target.closest('[data-wish]'))) {
      var w = wish(), id = el.getAttribute('data-wish'), at = w.indexOf(id);
      if (at >= 0) w.splice(at, 1); else w.push(id);
      store.set(KEYS.wish, w);
      el.setAttribute('aria-pressed', String(at < 0));
      toast(t(at < 0 ? 'toast.wishOn' : 'toast.wishOff')); return;
    }
    if ((el = e.target.closest('[data-toast]'))) { toast(t(el.getAttribute('data-toast'))); return; }
    if ((el = e.target.closest('.burger'))) {
      var nav = $('.shopnav'), open = nav.getAttribute('data-open') !== 'true';
      nav.setAttribute('data-open', String(open)); el.setAttribute('aria-expanded', String(open)); return;
    }
    if ((el = e.target.closest('[data-acc]'))) {
      var n = el.getAttribute('data-acc'), panel = document.getElementById('acc-' + n), opened = el.getAttribute('aria-expanded') !== 'true';
      el.setAttribute('aria-expanded', String(opened)); panel.hidden = !opened; accOpen[n] = opened; return;
    }
    if ((el = e.target.closest('[data-thumb]'))) { pdp.img = Number(el.getAttribute('data-thumb')); renderPdp(); return; }
    if ((el = e.target.closest('[data-variant]'))) { pdp.v = Number(el.getAttribute('data-variant')); renderPdp(); return; }
    if ((el = e.target.closest('[data-pdp-qty]'))) { pdp.qty = Math.max(1, Math.min(99, pdp.qty + Number(el.getAttribute('data-pdp-qty')))); renderPdp(); return; }
    if ((el = e.target.closest('[data-filter]'))) { toggleTag(el.getAttribute('data-filter')); return; }
    if ((el = e.target.closest('[data-clear-filters]'))) {
      shopState.tags = []; shopState.q = ''; shopState.cat = '';
      history.replaceState(null, '', 'shop.html'); var s = $('.searchbox input'); if (s) s.value = '';
      renderShop(); return;
    }
    if ((el = e.target.closest('[data-promo-remove]'))) { store.set(KEYS.promo, ''); renderCart(); return; }
  });

  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.matches('[data-line-input]')) setQty(Number(el.getAttribute('data-line-input')), el.value);
    else if (el.matches('[data-filter-check]')) toggleTag(el.getAttribute('data-filter-check'), el.checked);
    else if (el.matches('[data-sort]')) { shopState.sort = el.value; renderShop(); }
    else if (el.matches('[data-pdp-qty-input]')) { pdp.qty = Math.max(1, Math.min(99, parseInt(el.value, 10) || 1)); renderPdp(); }
    else if (el.matches('input[name="delivery"]')) renderCheckoutSummary();
  });

  document.addEventListener('input', function (e) {
    if (e.target.matches('[data-phone]')) formatPhoneInput(e.target);
  });

  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.matches('[data-demo-form]')) { e.preventDefault(); toast(t(f.getAttribute('data-demo-form'))); f.reset(); }
    else if (f.matches('[data-promo-form]')) {
      e.preventDefault();
      var code = f.elements.promo.value.trim().toUpperCase();
      store.set(KEYS.promo, code); f.reset(); renderCart();
    }
    else if (f.matches('[data-checkout]')) { e.preventDefault(); submitCheckout(f); }
    else if (f.matches('[data-search]') && page === 'shop') {
      e.preventDefault();
      shopState.q = f.elements.q.value.trim(); shopState.cat = '';
      history.replaceState(null, '', shopState.q ? 'shop.html?q=' + encodeURIComponent(shopState.q) : 'shop.html');
      renderShop();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeDrawer(); var nav = $('.shopnav'); if (nav) nav.setAttribute('data-open', 'false'); }
  });

  // Boşqa tabda savatça özgarsa — sinxronlaymiz
  window.addEventListener('storage', function (e) { if (e.key === KEYS.cart || e.key === KEYS.promo) renderCart(); });

  /* ----------------------------------------------------------------- boot */
  var s = $('.searchbox input'); if (s && param('q')) s.value = param('q');
  var phoneOut = $$('[data-cfg-phone]'); phoneOut.forEach(function (el) { el.textContent = CFG.phone; el.href = 'tel:' + String(CFG.phone).replace(/\s/g, ''); });
  $$('[data-cfg-email]').forEach(function (el) { el.textContent = CFG.email; el.href = 'mailto:' + CFG.email; });
  initShop(); initPdp(); initOrder();
  setLang(lang);
  var header = $('.masthead');
  if (header) window.addEventListener('scroll', function () { header.classList.toggle('is-scrolled', window.scrollY > 8); }, { passive: true });

  // ---------- ALYSIA slayderi: 5 soniyada o'zi aylanadi, sichqonça ustida tursa töxtaydi ----------
  $$('[data-slider]').forEach(function (box) {
    var track = box.querySelector('[data-slider-track]'), slides = track.children, n = slides.length, cur = 0, timer = null;
    var dots = box.querySelector('[data-slider-dots]');
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (var i = 0; i < n; i++) (function (i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'hero__dot';
      b.setAttribute('aria-label', t('hero.dot', { n: i + 1 })); b.addEventListener('click', function () { go(i); restart(); });
      dots.appendChild(b);
    })(i);
    function paint() { for (var i = 0; i < n; i++) dots.children[i].setAttribute('aria-current', i === cur); }
    function go(i) { cur = (i + n) % n; track.scrollTo({ left: slides[cur].offsetLeft, behavior: reduce ? 'auto' : 'smooth' }); paint(); }
    function restart() { clearInterval(timer); if (!reduce) timer = setInterval(function () { go(cur + 1); }, 5000); }
    box.querySelector('[data-slider-prev]').addEventListener('click', function () { go(cur - 1); restart(); });
    box.querySelector('[data-slider-next]').addEventListener('click', function () { go(cur + 1); restart(); });
    box.addEventListener('mouseenter', function () { clearInterval(timer); });
    box.addEventListener('mouseleave', restart);
    var st; track.addEventListener('scroll', function () { clearTimeout(st); st = setTimeout(function () {
      var c = Math.round(track.scrollLeft / track.clientWidth); if (c !== cur) { cur = c; paint(); } }, 120); }, { passive: true });
    paint(); restart();
  });

  // Tashqi foydalaniş uçun (README dagi misol)
  window.ALYSIA = { addItem: addToCart, cart: cart, totals: totals, setLang: setLang, setTheme: setTheme, money: money };
})();
