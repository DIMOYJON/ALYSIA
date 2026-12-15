/*
 * Payme Merchant API (JSON-RPC 2.0) — Payme serveri SIZNING serveringizga söröv yuboradi.
 * Hujjat: https://developer.help.paycom.uz/
 *
 * Kabinetda "Endpoint URL" sifatida https://SIZNING-DOMEN/api/payme ni körsating.
 * Barça summalar TIYINDA keladi (1 söm = 100 tiyin).
 */
const db = require('./db');
const SHOP = require('../assets/js/shop-data.js');

const TIMEOUT = 12 * 60 * 60 * 1000; // 12 soat — Payme talabi

// MXIK (IKPU) kodlari — https://tasnif.soliq.uz dan har bir mahsulot uçun oling.
// Fiskal çek uçun majburiy. Quyidagi qiymatlar NAMUNA, özingiznikiga almaştiring!
const MXIK = {
  default: { code: '00000000000000000', package_code: '0000000' }
};
const SHIPPING_TITLE = 'Yetkazib berish';

const E = {
  auth: [-32504, 'Avtorizatsiya xatosi', 'Недостаточно привилегий', 'Insufficient privileges'],
  method: [-32601, 'Metod topilmadi', 'Метод не найден', 'Method not found'],
  parse: [-32700, 'JSON xato', 'Ошибка парсинга JSON', 'Parse error'],
  amount: [-31001, 'Notöğri summa', 'Неверная сумма', 'Incorrect amount'],
  txNotFound: [-31003, 'Tranzaksiya topilmadi', 'Транзакция не найдена', 'Transaction not found'],
  cantCancel: [-31007, 'Buyurtma bajarilgan, bekor qilib bölmaydi', 'Заказ выполнен, отмена невозможна', 'Order completed, cannot cancel'],
  cantPerform: [-31008, 'Amalni bajarib bölmaydi', 'Невозможно выполнить операцию', 'Unable to perform operation'],
  orderNotFound: [-31050, 'Buyurtma topilmadi', 'Заказ не найден', 'Order not found'],
  orderBusy: [-31051, 'Buyurtma kutilmoqda yoki tölangan', 'Заказ уже оплачивается или оплачен', 'Order is already being paid or paid'],
  orderCancelled: [-31052, 'Buyurtma bekor qilingan', 'Заказ отменён', 'Order cancelled']
};

function err(id, e, data) {
  return { jsonrpc: '2.0', id, error: { code: e[0], message: { uz: e[1], ru: e[2], en: e[3] }, data: data || null } };
}
const ok = (id, result) => ({ jsonrpc: '2.0', id, result });

function authorized(req) {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Basic ')) return false;
  const decoded = Buffer.from(h.slice(6), 'base64').toString();
  return decoded === 'Paycom:' + process.env.PAYME_KEY;
}

/* Fiskal çek ma'lumotlari: items yig'indisi + shipping = amount böliši şart */
function receiptDetail(order) {
  let discountLeft = order.discount * 100;
  const sub = order.subtotal * 100;
  const items = order.items.map((it, i) => {
    const p = SHOP.byId(it.id);
    const m = MXIK[it.id] || MXIK.default;
    // çegirmani mahsulotlar orasida proporsional taqsimlaymiz
    let d = i === order.items.length - 1 ? discountLeft : Math.round(order.discount * 100 * (it.sum * 100) / sub);
    discountLeft -= d;
    return {
      title: (p ? p.name[0] : it.id),
      price: it.price * 100,
      count: it.qty,
      code: m.code,
      package_code: m.package_code,
      vat_percent: Number(process.env.VAT_PERCENT || 0),
      discount: d
    };
  });
  const detail = { receipt_type: 0, items };
  if (order.deliveryFee) detail.shipping = { title: SHIPPING_TITLE, price: order.deliveryFee * 100 };
  return detail;
}

function checkOrder(params, id) {
  const orderId = params.account && params.account.order_id;
  const order = db.state.orders[String(orderId)];
  if (!order) return { error: err(id, E.orderNotFound, 'order_id') };
  if (order.status === 'cancelled') return { error: err(id, E.orderCancelled, 'order_id') };
  if (order.status !== 'pending') return { error: err(id, E.orderBusy, 'order_id') };
  if (Number(params.amount) !== order.total * 100) return { error: err(id, E.amount) };
  return { order };
}

function cancelTx(tx, state, reason) {
  tx.state = state; tx.reason = reason; tx.cancel_time = Date.now();
  const order = db.state.orders[tx.order_id];
  if (!order) return;
  // -2: tölangan pul qaytarildi → buyurtma bekor.
  // -1: pul yeçilmagan (vaqt tugadi / mijoz voz keçdi) → buyurtma "pending" qoladi, qayta tölaş mumkin.
  if (state === -2) order.status = 'cancelled';
}

function handle(body) {
  const { id, method, params = {} } = body || {};
  const txs = db.state.paymeTx;

  switch (method) {
    case 'CheckPerformTransaction': {
      const r = checkOrder(params, id);
      if (r.error) return r.error;
      return ok(id, { allow: true, detail: receiptDetail(r.order) });
    }

    case 'CreateTransaction': {
      let tx = txs[params.id];
      if (tx) {
        if (tx.state !== 1) return err(id, E.cantPerform);
        if (Date.now() - tx.create_time > TIMEOUT) { cancelTx(tx, -1, 4); db.save(); return err(id, E.cantPerform); }
        return ok(id, { create_time: tx.create_time, transaction: tx.transaction, state: tx.state });
      }
      const r = checkOrder(params, id);
      if (r.error) return r.error;
      // bitta buyurtmaga faqat bitta oçiq tranzaksiya
      const busy = Object.values(txs).some(t => t.order_id === r.order.id && t.state === 1);
      if (busy) return err(id, E.orderBusy, 'order_id');
      tx = txs[params.id] = {
        id: params.id, transaction: db.nextId(), order_id: r.order.id, amount: params.amount,
        time: params.time, create_time: Date.now(), perform_time: 0, cancel_time: 0, state: 1, reason: null
      };
      db.save();
      return ok(id, { create_time: tx.create_time, transaction: tx.transaction, state: tx.state });
    }

    case 'PerformTransaction': {
      const tx = txs[params.id];
      if (!tx) return err(id, E.txNotFound);
      if (tx.state === 1) {
        if (Date.now() - tx.create_time > TIMEOUT) { cancelTx(tx, -1, 4); db.save(); return err(id, E.cantPerform); }
        tx.state = 2; tx.perform_time = Date.now();
        const order = db.state.orders[tx.order_id];
        order.status = 'paid'; order.paidAt = tx.perform_time; order.paidVia = 'payme';
        db.save();
        // ← şu yerda Telegram / SMS / CRM ga xabar yuborişingiz mumkin
      }
      if (tx.state === 2) return ok(id, { transaction: tx.transaction, perform_time: tx.perform_time, state: tx.state });
      return err(id, E.cantPerform);
    }

    case 'CancelTransaction': {
      const tx = txs[params.id];
      if (!tx) return err(id, E.txNotFound);
      if (tx.state === 1) cancelTx(tx, -1, params.reason);
      else if (tx.state === 2) {
        const order = db.state.orders[tx.order_id];
        if (order && order.shipped) return err(id, E.cantCancel); // jönatilgan buyurtmani qaytarib bölmaydi
        cancelTx(tx, -2, params.reason);
      }
      db.save();
      return ok(id, { transaction: tx.transaction, cancel_time: tx.cancel_time, state: tx.state });
    }

    case 'CheckTransaction': {
      const tx = txs[params.id];
      if (!tx) return err(id, E.txNotFound);
      return ok(id, {
        create_time: tx.create_time, perform_time: tx.perform_time, cancel_time: tx.cancel_time,
        transaction: tx.transaction, state: tx.state, reason: tx.reason
      });
    }

    case 'GetStatement': {
      const list = Object.values(txs)
        .filter(t => t.time >= params.from && t.time <= params.to)
        .map(t => ({
          id: t.id, time: t.time, amount: t.amount, account: { order_id: t.order_id },
          create_time: t.create_time, perform_time: t.perform_time, cancel_time: t.cancel_time,
          transaction: t.transaction, state: t.state, reason: t.reason
        }));
      return ok(id, { transactions: list });
    }

    default:
      return err(id, E.method);
  }
}

/* Express handler — Payme doim HTTP 200 kutadi, xato JSON içida qaytariladi */
function route(req, res) {
  if (!authorized(req)) return res.json(err(req.body && req.body.id, E.auth));
  try { res.json(handle(req.body)); }
  catch (e) { console.error('[payme]', e); res.json(err(req.body && req.body.id, E.cantPerform)); }
}

/* Tölov sahifasi havolasi: https://checkout.paycom.uz/<base64> */
function payUrl(order, returnUrl, lang) {
  const base = process.env.PAYME_TEST === '1' ? 'https://test.paycom.uz/' : 'https://checkout.paycom.uz/';
  const l = lang === 'uz' ? 'uz' : lang === 'en' || lang === 'zh' ? 'en' : 'ru';
  const raw = `m=${process.env.PAYME_MERCHANT_ID};ac.order_id=${order.id};a=${order.total * 100};c=${returnUrl};l=${l}`;
  return base + Buffer.from(raw).toString('base64');
}

module.exports = { route, payUrl, handle };
