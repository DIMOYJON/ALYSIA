# ALYSIA — Payme va Click integratsiyasi

Bu qo‘llanma xaridor saytdan turib **Payme** yoki **Click** orqali qanday to‘lashini va buning
uchun nimalarni sozlash kerakligini tushuntiradi. Tayyor ishlaydigan kod `server/` papkasida.

---

## 1. Umumiy sxema

```
 Xaridor           ALYSIA sayti (brauzer)        ALYSIA serveri            Payme / Click
    │  savatcha → checkout  │                          │                          │
    │──────────────────────▶│  POST /api/orders        │                          │
    │                       │─────────────────────────▶│ narxni o‘zi hisoblaydi,  │
    │                       │                          │ buyurtma #1001 = pending │
    │                       │◀──────── payUrl ─────────│                          │
    │◀── to‘lov sahifasiga yo‘naltiriladi ─────────────────────────────────────────▶│
    │   karta / ilova orqali to‘laydi (karta ma’lumoti bizga KELMAYDI)              │
    │                       │                          │◀── tekshiruv so‘rovlari ─│
    │                       │                          │    (Payme: JSON-RPC,     │
    │                       │                          │     Click: Prepare/Complete)
    │                       │                          │── “OK, to‘landi” ───────▶│
    │◀── return_url: order.html?id=1001  (holat: To‘landi ✓) ──────────────────────│
```

**Eng muhim qoida:** buyurtma “to‘landi” holatiga faqat Payme yoki Click **serverdan-serverga**
tasdiq yuborgandan keyin o‘tadi. Xaridorning brauzeri `order.html` ga qaytgani to‘lov bo‘lganini
anglatmaydi.

Ikkala tizim ham **sizning serveringizga** so‘rov yuboradi. Shuning uchun faqat statik hosting
(GitHub Pages, oddiy HTML hosting) yetmaydi: HTTPS bilan doim ishlab turadigan backend kerak.
`server/` papkasidagi Node.js server aynan shu vazifani bajaradi.

---

## 2. Serverni ishga tushirish

```bash
cd server
npm install
cp .env.example .env      # kalitlarni shu faylga yozing
npm test                  # Payme va Click oqimini pulsiz tekshiradi
npm start                 # sayt + API: http://localhost:3000
```

Server ishga tushganda:

- butun saytni o‘zi ko‘rsatadi;
- `assets/js/config.js` ni avtomatik ravishda `apiBase: '/api'` bilan almashtiradi — savatcha
  **demo** rejimdan **real** rejimga o‘tadi;
- quyidagi manzillarni ochadi:

| Manzil | Kim chaqiradi | Vazifasi |
|---|---|---|
| `POST /api/orders` | sayt | buyurtma yaratadi, `payUrl` qaytaradi |
| `GET /api/orders/:id` | sayt (`order.html`) | buyurtma holati |
| `POST /api/payme` | **Payme** | Merchant API (JSON-RPC) |
| `POST /api/click/prepare` | **Click** | 1-bosqich: tekshirish |
| `POST /api/click/complete` | **Click** | 2-bosqich: to‘lovni tasdiqlash |

Hostingga qo‘yish (VPS, Railway, Render va h.k.): Node 18+ kerak. `PUBLIC_URL` ga haqiqiy
domeningizni yozing (masalan `https://alysia.uz`). HTTPS bo‘lishi **shart**.

> `server/data/db.json` — namuna uchun oddiy fayl-baza. Real savdoda PostgreSQL yoki MySQL’ga
> o‘tkazing: tranzaksiya yo‘qolsa, pul yechilgan-u buyurtma ko‘rinmay qolishi mumkin.

---

## 3. Payme

### 3.1. Ulanish

1. **business.payme.uz** da yuridik shaxs yoki YaTT sifatida ro‘yxatdan o‘ting va **kassa** yarating.
2. Kassa sozlamalarida quyidagilarni oling:
   - **Merchant ID** (kassa ID’si) → `.env` dagi `PAYME_MERCHANT_ID`
   - **Kalit** (test va ishchi kalitlar alohida) → `PAYME_KEY`
3. Kassa sozlamalarida:
   - **Endpoint URL**: `https://alysia.uz/api/payme`
   - **Hisob (account) maydoni**: `order_id` (kodda `ac.order_id` deb ishlatiladi)

### 3.2. To‘lov sahifasiga yo‘naltirish

Server parametrlarni `;` bilan birlashtirib, base64 qiladi:

```
m=MERCHANT_ID;ac.order_id=1001;a=37000000;c=https://alysia.uz/order.html?id=1001;l=uz
                                  └─ summa TIYINDA (370 000 so‘m × 100)
→ https://checkout.paycom.uz/bT1NRVJDSEFOVF9JRDthYy5vcmRlcl9pZD0xMDAx...
```

Test rejimda (`PAYME_TEST=1`) manzil `https://test.paycom.uz/` bo‘ladi. Kod: `server/payme.js → payUrl()`.

### 3.3. Payme serveringizga yuboradigan so‘rovlar

Har bir so‘rovda `Authorization: Basic base64("Paycom:KALIT")` sarlavhasi keladi — kalit mos
kelmasa, `-32504` qaytariladi. Javob har doim **HTTP 200**, xato esa JSON ichida beriladi.

| Metod | Qachon | Server nima qiladi |
|---|---|---|
| `CheckPerformTransaction` | to‘lovdan oldin | buyurtma bormi, summasi to‘g‘rimi; **fiskal chek** (`detail`) qaytaradi |
| `CreateTransaction` | xaridor “To‘lash”ni bosdi | tranzaksiya yaratadi (holat `1`) |
| `PerformTransaction` | pul yechildi | holat `2`, **buyurtma = paid** |
| `CancelTransaction` | bekor qilish yoki pulni qaytarish | holat `-1` yoki `-2` |
| `CheckTransaction` | Payme holatni so‘raydi | tranzaksiya ma’lumotlari |
| `GetStatement` | solishtirish (sverka) | davr bo‘yicha ro‘yxat |

Asosiy xato kodlari: `-31001` noto‘g‘ri summa · `-31003` tranzaksiya topilmadi ·
`-31008` bajarib bo‘lmaydi · `-31050…-31099` buyurtma xatolari (topilmadi, band, bekor qilingan) ·
`-31007` jo‘natilgan buyurtmani bekor qilib bo‘lmaydi · `-32601` metod topilmadi.

Muhim qoidalar (kodda hammasi bor):

- Bir xil `id` bilan `CreateTransaction` qayta kelsa — **o‘sha** tranzaksiyani qaytaring.
- Bitta buyurtmaga bir vaqtda faqat bitta ochiq tranzaksiya bo‘ladi.
- Tranzaksiya 12 soat ichida bajarilmasa, u `reason: 4` bilan bekor qilinadi.

### 3.4. Fiskal chek (MXIK)

`CheckPerformTransaction` javobida har bir mahsulot uchun **MXIK (IKPU) kodi** va **o‘lchov birligi
kodi** (`package_code`) bo‘lishi kerak. Ularni **tasnif.soliq.uz** dan oling va `server/payme.js`
ichidagi `MXIK` jadvaliga yozing:

```js
const MXIK = {
  default:  { code: '…17 xonali kod…', package_code: '…' },
  monstera: { code: '…', package_code: '…' }
};
```

Chekdagi summa (`price × count − discount` + `shipping`) to‘lov summasiga **aniq** teng bo‘lishi
kerak — kod promo-kod chegirmasini mahsulotlarga avtomatik taqsimlaydi. QQS foizi: `.env → VAT_PERCENT`.

### 3.5. Sinash

1. `PAYME_TEST=1` va **test kalitini** qo‘ying.
2. Serverni internetdan ochiladigan qilib ishga tushiring (hosting yoki `ngrok`/`cloudflared` tunnel).
3. Payme biznes kabinetidagi **test (sandbox)** bo‘limida endpoint URL’ni kiriting va barcha
   ssenariylarni (yaratish, bajarish, bekor qilish, noto‘g‘ri summa, noto‘g‘ri kalit) o‘tkazing.
4. Hammasi yashil bo‘lgach — ishchi kalitni qo‘ying va `PAYME_TEST=0` qiling.

---

## 4. Click

### 4.1. Ulanish

1. **merchant.click.uz** da ro‘yxatdan o‘ting (yoki Click bilan shartnoma tuzing) va servis yarating.
2. Quyidagilarni oling → `.env`:
   - `CLICK_SERVICE_ID`
   - `CLICK_MERCHANT_ID`
   - `CLICK_SECRET_KEY` (hech kimga bermang)
3. Servis sozlamalarida:
   - **Prepare URL**: `https://alysia.uz/api/click/prepare`
   - **Complete URL**: `https://alysia.uz/api/click/complete`

### 4.2. To‘lov sahifasiga yo‘naltirish

```
https://my.click.uz/services/pay?service_id=…&merchant_id=…&amount=370000
        &transaction_param=1001&return_url=https%3A%2F%2Falysia.uz%2Forder.html%3Fid%3D1001
                    └─ summa SO‘MDA (Payme’dan farqli)
```

Kod: `server/click.js → payUrl()`.

### 4.3. Ikki bosqichli tasdiqlash

Click `application/x-www-form-urlencoded` formatida POST yuboradi.

**Prepare** (`action = 0`) — imzo:

```
md5(click_trans_id + service_id + SECRET_KEY + merchant_trans_id + amount + action + sign_time)
```

Server imzoni, buyurtmani va summani tekshiradi, `merchant_prepare_id` qaytaradi.

**Complete** (`action = 1`) — imzoga `merchant_prepare_id` qo‘shiladi:

```
md5(click_trans_id + service_id + SECRET_KEY + merchant_trans_id + merchant_prepare_id + amount + action + sign_time)
```

Agar so‘rovdagi `error < 0` bo‘lsa, pul yechilmagan bo‘ladi va tranzaksiya bekor qilinadi.
Aks holda **buyurtma = paid**.

Javobdagi `error` kodlari: `0` muvaffaqiyatli · `-1` imzo xato · `-2` noto‘g‘ri summa ·
`-3` action topilmadi · `-4` allaqachon to‘langan · `-5` buyurtma topilmadi ·
`-6` tranzaksiya topilmadi · `-8` so‘rov xatosi · `-9` bekor qilingan.

### 4.4. Sinash

Click merchant kabinetida test rejimi bor. U Prepare/Complete so‘rovlarini sizning URL’ingizga
yuborib, javoblarni tekshiradi. Lokal tekshiruv uchun `npm test` imzolarni xuddi Click kabi
hisoblab, butun oqimni o‘tkazadi.

---

## 5. Xavfsizlik bo‘yicha tekshiruv ro‘yxati

- [ ] Kalitlar faqat `server/.env` da turadi. Ular `config.js` ga, saytga yoki git’ga tushmaydi.
- [ ] Narx **har doim** serverda `shop-data.js` katalogidan qayta hisoblanadi. Brauzerdan kelgan
      narx e’tiborga olinmaydi (`npm test` buni ham tekshiradi).
- [ ] Sayt va API faqat **HTTPS** orqali ishlaydi.
- [ ] Buyurtmani “to‘landi” qilish faqat `PerformTransaction` / Click `Complete` ichida bo‘ladi.
- [ ] Takroriy so‘rovlar xavfsiz: bitta to‘lov ikki marta hisoblanmaydi.
- [ ] (Tavsiya) Payme va Click hujjatlarida ko‘rsatilgan IP manzillardan kelmagan callback’larni rad eting.
- [ ] (Tavsiya) Yangi yoki to‘langan buyurtma haqida Telegram-botga xabar yuboring
      (kodda `← bu yerda` izohlari qo‘yilgan joylar).

## 6. Rasmiy hujjatlar

- Payme Merchant API: https://developer.help.paycom.uz/
- Click SHOP API: https://docs.click.uz/
- MXIK kodlari: https://tasnif.soliq.uz/
