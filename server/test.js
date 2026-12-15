/*
 * Payme va Click oqimini lokal tekşiriş (haqiqiy pul ketmaydi):
 *   npm test
 * Vaqtinçalik bazada buyurtma yaratadi, keyin Payme va Click serverlari
 * yuboradigan sörövlarni taqlid qiladi.
 */
const os = require('os'), path = require('path'), assert = require('assert');
process.env.DB_FILE = path.join(os.tmpdir(), 'alysia-test-' + Date.now() + '.json');
Object.assign(process.env, {
  PAYME_MERCHANT_ID: 'test-merchant', PAYME_KEY: 'test-key', PAYME_TEST: '1',
  CLICK_SERVICE_ID: '111', CLICK_MERCHANT_ID: '222', CLICK_SECRET_KEY: 'secret', PUBLIC_URL: 'http://localhost'
});
const app = require('./index');
const { md5 } = require('./click');

const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
const post = (p, body, headers = {}) => fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) }).then(r => r.json());
const form = (p, body) => fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body) }).then(r => r.json());
const AUTH = { Authorization: 'Basic ' + Buffer.from('Paycom:test-key').toString('base64') };
const rpc = (method, params) => post('/api/payme', { id: 1, method, params }, AUTH);

const newOrder = payment => post('/api/orders', {
  lines: [{ id: 'oupei-ginseng', v: 0, qty: 1 }, { id: 'a-101', v: 0, qty: 1, price: 1 /* soxta narx — e'tiborsiz qolişi kerak */ }],
  promo: 'ALYSIA10', lang: 'uz', payment,
  customer: { name: 'Test', phone: '+998901234567' }, delivery: { method: 'courier', city: 'Toşkent', address: 'Test 1' }
});

(async () => {
  try {
    /* ---------------- Payme ---------------- */
    const { order, payUrl } = await newOrder('payme');
    assert.strictEqual(order.total, 540000, 'server narxni özi hisoblaşi kerak'); // (500 000 + 100 000) − 10% = 540 000 ≥ 500 000 → yetkazib beriş bepul
    const decoded = Buffer.from(payUrl.split('/').pop(), 'base64').toString();
    assert(decoded.includes('ac.order_id=' + order.id) && decoded.includes('a=54000000'));
    console.log('✓ buyurtma', order.id, order.total, 'söm →', payUrl.slice(0, 40) + '…');

    let r = await post('/api/payme', { id: 1, method: 'CheckPerformTransaction', params: {} }, { Authorization: 'Basic eDp5' });
    assert.strictEqual(r.error.code, -32504); console.log('✓ notöğri parol → -32504');

    r = await rpc('CheckPerformTransaction', { amount: 100, account: { order_id: order.id } });
    assert.strictEqual(r.error.code, -31001); console.log('✓ notöğri summa → -31001');

    r = await rpc('CheckPerformTransaction', { amount: 54000000, account: { order_id: '999999' } });
    assert.strictEqual(r.error.code, -31050); console.log('✓ yöq buyurtma → -31050');

    r = await rpc('CheckPerformTransaction', { amount: 54000000, account: { order_id: order.id } });
    assert(r.result.allow);
    const d = r.result.detail;
    const sum = d.items.reduce((s, i) => s + i.price * i.count - i.discount, 0) + (d.shipping ? d.shipping.price : 0);
    assert.strictEqual(sum, 54000000, 'çek summasi = to‘lov summasi'); console.log('✓ CheckPerformTransaction + fiskal çek mos');

    const txId = 'payme-tx-1', now = Date.now();
    r = await rpc('CreateTransaction', { id: txId, time: now, amount: 54000000, account: { order_id: order.id } });
    assert.strictEqual(r.result.state, 1);
    const again = await rpc('CreateTransaction', { id: txId, time: now, amount: 54000000, account: { order_id: order.id } });
    assert.strictEqual(again.result.transaction, r.result.transaction); console.log('✓ CreateTransaction (takroriy söröv ham töğri)');

    r = await rpc('CreateTransaction', { id: 'other', time: now, amount: 54000000, account: { order_id: order.id } });
    assert.strictEqual(r.error.code, -31051); console.log('✓ ikkinçi tranzaksiya bloklandi → -31051');

    r = await rpc('PerformTransaction', { id: txId });
    assert.strictEqual(r.result.state, 2);
    const st = await fetch(base + '/api/orders/' + order.id).then(x => x.json());
    assert.strictEqual(st.order.status, 'paid'); assert.strictEqual(st.payUrl, null); console.log('✓ PerformTransaction → buyurtma tölandi');

    r = await rpc('CheckTransaction', { id: txId }); assert.strictEqual(r.result.state, 2);
    r = await rpc('GetStatement', { from: now - 1000, to: now + 1000 }); assert.strictEqual(r.result.transactions.length, 1);
    r = await rpc('CancelTransaction', { id: txId, reason: 5 }); assert.strictEqual(r.result.state, -2);
    console.log('✓ CheckTransaction, GetStatement, CancelTransaction (qaytariş) işlaydi');

    /* ---------------- Click ---------------- */
    const c = (await newOrder('click')).order;
    const base1 = { click_trans_id: '5001', service_id: '111', click_paydoc_id: '77', merchant_trans_id: c.id, amount: String(c.total) + '.00', error: '0', error_note: 'Success', sign_time: '2026-11-30 12:00:00' };
    let p = { ...base1, action: '0' };
    p.sign_string = md5(p.click_trans_id + p.service_id + 'secret' + p.merchant_trans_id + p.amount + p.action + p.sign_time);
    let cr = await form('/api/click/prepare', { ...p, sign_string: 'bad' });
    assert.strictEqual(cr.error, -1); console.log('✓ Click: notöğri imzo → -1');
    cr = await form('/api/click/prepare', p);
    assert.strictEqual(cr.error, 0); console.log('✓ Click Prepare → merchant_prepare_id', cr.merchant_prepare_id);

    const q = { ...base1, action: '1', merchant_prepare_id: String(cr.merchant_prepare_id) };
    q.sign_string = md5(q.click_trans_id + q.service_id + 'secret' + q.merchant_trans_id + q.merchant_prepare_id + q.amount + q.action + q.sign_time);
    cr = await form('/api/click/complete', q);
    assert.strictEqual(cr.error, 0);
    const cs = await fetch(base + '/api/orders/' + c.id).then(x => x.json());
    assert.strictEqual(cs.order.status, 'paid'); console.log('✓ Click Complete → buyurtma tölandi');
    cr = await form('/api/click/complete', q); assert.strictEqual(cr.error, -4); console.log('✓ Click: ikkinçi marta → -4 (allaqaçon tölangan)');

    console.log('\nHamma testlar ötdi ✔');
  } catch (e) {
    console.error('✗', e); process.exitCode = 1;
  } finally { server.close(); }
})();
