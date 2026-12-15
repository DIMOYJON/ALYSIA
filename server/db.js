/*
 * Oddiy JSON-fayl "baza". Namuna uçun yetarli, lekin real dökonda
 * PostgreSQL / MySQL / MongoDB ga almaştiring — tranzaksiyalar yöqolmasligi şart.
 */
const fs = require('fs');
const path = require('path');

const FILE = process.env.DB_FILE || path.join(__dirname, 'data', 'db.json');
let state = { seq: 1000, orders: {}, paymeTx: {}, clickTx: {} };

try { state = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { /* birinçi işga tuşiriş */ }

function save() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, FILE);
}

function nextId() { state.seq += 1; save(); return String(state.seq); }

module.exports = { state, save, nextId };
