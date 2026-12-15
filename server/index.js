/*
 * ALYSIA — namuna server (Node.js + Express).
 *   cd server && npm install && cp .env.example .env && npm start
 * Sayt http://localhost:3000 da oçiladi, savatça endi REAL buyurtma yaratadi.
 */
const fs = require('fs');
const path = require('path');

// .env ni öqiymiz (qöşimça paketsiz)
try {
  fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split('\n').forEach(line => {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  });
} catch (e) { /* .env yöq */ }

const express = require('express');
const SHOP = require('../assets/js/shop-data.js');
const db = require('./db');
const payme = require('./payme');
const click = require('./click');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_URL = (process.env.PUBLIC_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
const ROOT = path.join(__dirname, '..');

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' })); // Click form-urlencoded yuboradi

/* ---------- saytni ulaymiz: config.js ni "jonli" rejimga almaştiramiz ---------- */
app.get('/assets/js/config.js', (req, res) => {
  res.type('application/javascript').send('window.ALYSIA_CONFIG = ' + JSON.stringify({
    apiBase: '/api', defaultLang: 'uz',
    phone: process.env.SHOP_PHONE || '+998 90 000 00 00',
    email: process.env.SHOP_EMAIL || 'info@alysia.uz'
  }) + ';');
});
app.use((req, res, next) => (req.path.startsWith('/server') ? res.sendStatus(404) : next())); // server kodini yaşiramiz
app.use(express.static(ROOT, { dotfiles: 'ignore', extensions: ['html'] }));

/* ---------- buyurtmalar ---------- */
const publicOrder = o => ({
  id: o.id, status: o.status, payment: o.payment, items: o.items, subtotal: o.subtotal,
  discount: o.discount, deliveryFee: o.deliveryFee, total: o.total, createdAt: o.createdAt
});
const returnUrl = o => `${PUBLIC_URL}/order.html?id=${encodeURIComponent(o.id)}`;
function payUrlFor(o) {
  if (o.status !== 'pending') return null;
  if (o.payment === 'payme') return payme.payUrl(o, returnUrl(o), o.lang);
  if (o.payment === 'click') return click.payUrl(o, returnUrl(o));
  return null;
}

app.post('/api/orders', (req, res) => {
  const b = req.body || {};
  const phone = String(b.customer && b.customer.phone || '').replace(/[^\d+]/g, '');
  const name = String(b.customer && b.customer.name || '').trim().slice(0, 100);
  const method = b.delivery && b.delivery.method === 'pickup' ? 'pickup' : 'courier';
  const payment = ['payme', 'click', 'cash'].includes(b.payment) ? b.payment : null;
  if (!/^\+998\d{9}$/.test(phone) || name.length < 2 || !payment) return res.status(400).json({ error: 'invalid_customer' });
  if (method === 'courier' && !String(b.delivery.address || '').trim()) return res.status(400).json({ error: 'invalid_address' });

  // Narxni HEÇ QAÇON brauzerdan olmaymiz — katalogdan qayta hisoblaymiz
  const t = SHOP.computeTotals(Array.isArray(b.lines) ? b.lines.slice(0, 50) : [], { promo: b.promo, delivery: method });
  if (!t.items.length) return res.status(400).json({ error: 'empty_cart' });

  const id = db.nextId();
  const order = db.state.orders[id] = {
    id, createdAt: Date.now(), status: payment === 'cash' ? 'new' : 'pending', payment,
    lang: ['uz', 'en', 'zh'].includes(b.lang) ? b.lang : 'uz',
    customer: { name, phone, email: String(b.customer.email || '').slice(0, 200) },
    delivery: { method, city: String(b.delivery.city || '').slice(0, 100), address: String(b.delivery.address || '').slice(0, 300) },
    comment: String(b.comment || '').slice(0, 1000),
    items: t.items, subtotal: t.subtotal, discount: t.discount, promo: t.promo,
    deliveryFee: t.delivery, total: t.total
  };
  db.save();
  // ← bu yerda yangi buyurtma haqida Telegram-botga xabar yuborişingiz mumkin
  res.json({ order: publicOrder(order), payUrl: payUrlFor(order) });
});

app.get('/api/orders/:id', (req, res) => {
  const o = db.state.orders[req.params.id];
  if (!o) return res.status(404).json({ error: 'not_found' });
  res.json({ order: publicOrder(o), payUrl: payUrlFor(o) });
});

/* ---------- tölov tizimlari callback'lari ---------- */
app.post('/api/payme', payme.route);
app.post('/api/click/prepare', click.prepare);
app.post('/api/click/complete', click.complete);

if (require.main === module) {
  app.listen(PORT, () => console.log(`ALYSIA: ${PUBLIC_URL}  (Payme: ${PUBLIC_URL}/api/payme, Click: ${PUBLIC_URL}/api/click/prepare|complete)`));
}
module.exports = app;
