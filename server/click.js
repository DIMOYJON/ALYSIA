/*
 * Click SHOP API — Click serveri ikki bosqiçda söröv yuboradi:
 *   1) Prepare  (action = 0) — buyurtma bormi, summa töğrimi?
 *   2) Complete (action = 1) — pul yeçildi, buyurtmani "tölandi" qiling.
 * Hujjat: https://docs.click.uz/
 *
 * Click kabinetida:
 *   Prepare URL  → https://SIZNING-DOMEN/api/click/prepare
 *   Complete URL → https://SIZNING-DOMEN/api/click/complete
 * Summalar SÖMDA keladi (masalan "740000.00").
 */
const crypto = require('crypto');
const db = require('./db');

const md5 = s => crypto.createHash('md5').update(s).digest('hex');
const reply = (b, extra) => Object.assign({ click_trans_id: b.click_trans_id, merchant_trans_id: b.merchant_trans_id }, extra);
const fail = (b, error, note) => reply(b, { error, error_note: note });

function common(b, withPrepareId) {
  const required = ['click_trans_id', 'service_id', 'merchant_trans_id', 'amount', 'action', 'sign_time', 'sign_string'];
  if (withPrepareId) required.push('merchant_prepare_id');
  if (required.some(k => b[k] === undefined || b[k] === '')) return fail(b, -8, 'Error in request from click');
  if (String(b.service_id) !== String(process.env.CLICK_SERVICE_ID)) return fail(b, -1, 'SIGN CHECK FAILED!');
  const sign = md5(
    String(b.click_trans_id) + b.service_id + process.env.CLICK_SECRET_KEY + b.merchant_trans_id +
    (withPrepareId ? b.merchant_prepare_id : '') + b.amount + b.action + b.sign_time
  );
  if (sign !== b.sign_string) return fail(b, -1, 'SIGN CHECK FAILED!');
  return null;
}

function prepare(req, res) {
  const b = req.body || {};
  const bad = common(b, false); if (bad) return res.json(bad);
  if (String(b.action) !== '0') return res.json(fail(b, -3, 'Action not found'));
  const order = db.state.orders[String(b.merchant_trans_id)];
  if (!order) return res.json(fail(b, -5, 'User does not exist'));
  if (order.status === 'paid') return res.json(fail(b, -4, 'Already paid'));
  if (order.status === 'cancelled') return res.json(fail(b, -9, 'Transaction cancelled'));
  if (Math.abs(parseFloat(b.amount) - order.total) > 0.01) return res.json(fail(b, -2, 'Incorrect parameter amount'));

  const prepareId = db.nextId();
  db.state.clickTx[prepareId] = {
    prepare_id: prepareId, click_trans_id: String(b.click_trans_id), click_paydoc_id: b.click_paydoc_id,
    order_id: order.id, amount: b.amount, status: 'prepared', created: Date.now()
  };
  db.save();
  res.json(reply(b, { merchant_prepare_id: Number(prepareId), error: 0, error_note: 'Success' }));
}

function complete(req, res) {
  const b = req.body || {};
  const bad = common(b, true); if (bad) return res.json(bad);
  if (String(b.action) !== '1') return res.json(fail(b, -3, 'Action not found'));
  const tx = db.state.clickTx[String(b.merchant_prepare_id)];
  if (!tx || tx.click_trans_id !== String(b.click_trans_id)) return res.json(fail(b, -6, 'Transaction does not exist'));
  const order = db.state.orders[tx.order_id];
  if (!order) return res.json(fail(b, -5, 'User does not exist'));
  if (tx.status === 'completed') return res.json(fail(b, -4, 'Already paid'));
  if (tx.status === 'cancelled') return res.json(fail(b, -9, 'Transaction cancelled'));
  if (Math.abs(parseFloat(b.amount) - order.total) > 0.01) return res.json(fail(b, -2, 'Incorrect parameter amount'));

  // Click "error" < 0 yuborsa — pul yeçilmagan, tranzaksiyani bekor qilamiz
  if (Number(b.error) < 0) {
    tx.status = 'cancelled'; db.save();
    return res.json(fail(b, -9, 'Transaction cancelled'));
  }
  if (order.status === 'paid') return res.json(fail(b, -4, 'Already paid'));

  tx.status = 'completed'; tx.completed = Date.now();
  order.status = 'paid'; order.paidAt = tx.completed; order.paidVia = 'click';
  db.save();
  // ← şu yerda Telegram / SMS / CRM ga xabar yuborişingiz mumkin
  res.json(reply(b, { merchant_confirm_id: Number(tx.prepare_id), error: 0, error_note: 'Success' }));
}

/* Tölov sahifasi havolasi */
function payUrl(order, returnUrl) {
  const q = new URLSearchParams({
    service_id: process.env.CLICK_SERVICE_ID,
    merchant_id: process.env.CLICK_MERCHANT_ID,
    amount: String(order.total),
    transaction_param: order.id,
    return_url: returnUrl
  });
  return 'https://my.click.uz/services/pay?' + q.toString();
}

module.exports = { prepare, complete, payUrl, md5 };
