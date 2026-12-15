# ALYSIA — o‘simliklar do‘koni sayti

Statik HTML/CSS/JS sayt, framework ham, yig‘ish (build) bosqichi ham kerak emas. Imkoniyatlari:

- **ALYSIA brendi**: logotiplar (yashil emblema + oltin yozuv), favicon, ilova ikonkalari, ijtimoiy tarmoqlar uchun rasm (OG)
- **Kunduzgi / kechki rejim**: tugma bilan almashadi va tanlov eslab qolinadi. Birinchi kirishda tizim sozlamasi olinadi
- **3 til**: O‘zbekcha (**yangi lotin alifbosi**: Ö ö, Ğ ğ, Ş ş, Ç ç), English, 中文
- **To‘liq ishlaydigan savatcha**: qo‘shish, sonini o‘zgartirish, o‘chirish, o‘lcham variantlari, promo-kod,
  bepul yetkazib berish chegarasi, checkout, buyurtma holati sahifasi
- **Payme va Click** integratsiyasi (`server/`, batafsil: [PAYMENTS.md](PAYMENTS.md))

## Ishga tushirish

**Demo (serversiz):** `index.html` ni brauzerda oching yoki istalgan statik hostingga yuklang.
Savatcha va checkout ishlaydi, lekin buyurtma faqat brauzerda saqlanadi va to‘lov ochilmaydi.

**Real (to‘lovlar bilan):**

```bash
cd server && npm install && cp .env.example .env && npm start
# → http://localhost:3000
```

## Sahifalar

| Fayl | Vazifasi |
|---|---|
| `index.html` | Toifalar, yangi o‘simliklar, brend bloki, oson o‘simliklar, qo‘llanmalar |
| `shop.html` | Filtrlar, tezkor chiplar, qidiruv (`?q=`), toifa (`?cat=`), teg (`?tag=`), saralash |
| `product.html?id=a-101` | Mahsulot rasmlari, brend, artikul, hajmi, soni, akkordeon |
| `gallery.html` | Barcha 50 ta mahsulot rasmi: brend bo‘yicha filtr, kattalashtirib ko‘rish (← → Esc) |
| `cart.html` | Savatcha, promo-kod, bepul yetkazishgacha progress |
| `checkout.html` | Aloqa, yetkazib berish (kuryer/olib ketish), to‘lov (Payme/Click/naqd), +998 maskasi |
| `order.html?id=…` | Buyurtma holati — Payme/Click to‘lovdan keyin shu yerga qaytaradi |
| `care.html`, `about.html` | Parvarish qo‘llanmalari, do‘kon haqida, aloqa formasi |

## Fayllar

```
alysia/
├── *.html
├── site.webmanifest
├── assets/
│   ├── css/style.css        dizayn tizimi, kunduzgi/kechki ranglar
│   ├── js/config.js         apiBase, telefon, email
│   ├── js/i18n.js           barcha tarjimalar [uz, en, zh]
│   ├── js/shop-data.js      mahsulotlar, narxlar, promo-kodlar, yetkazib berish narxi
│   ├── js/main.js           til, rejim, savatcha, filtrlar, checkout
│   └── img/                 logotiplar, ikonkalar, mahsulot rasmlari (a-*.png, o-*.png)
│       └── thumb/           kartochkalar uchun yengil WebP nusxalar
├── server/                  Node.js: buyurtmalar + Payme + Click
├── PAYMENTS.md              to‘lov integratsiyasi qo‘llanmasi
└── README.md
```

## Logotiplar (`assets/img/`)

| Fayl | O‘lcham | Qayerda |
|---|---|---|
| `logo-emblem.png` | 219×160 (2x) | Header (54 px), footer, buyurtma sahifasi |
| `logo-wordmark.png` | 337×96 (2x) | Header (30 px balandlik), footer |
| `logo-emblem-512.png`, `logo-wordmark-sm.png` | — | Zaxira (boshqa joylar uchun) |
| `favicon.ico`, `favicon-16/32/48.png` | 16–48 | Brauzer tabi |
| `apple-touch-icon.png` | 180×180 | iPhone “Bosh ekranga qo‘shish” |
| `icon-192.png`, `icon-512.png`, `icon-512-maskable.png` | 192, 512 | Android / PWA |
| `og-image.jpg` | 1200×630 | Telegram, Facebook va boshqa tarmoqlarda ulashganda |

Logoni almashtirish uchun shu nomdagi fayllarni yangisiga almashtirish kifoya.

## Sozlash

- **Ranglar:** `assets/css/style.css` boshidagi `[data-theme="light"]` va `[data-theme="dark"]` bloklari
  (`--gold` — oltin aksent, `--leaf` — asosiy yashil tugmalar).
- **Mahsulotlar va narxlar:** `assets/js/shop-data.js`. Narxlar butun so‘mda yoziladi. Nom va tavsif
  `[uz, en, zh]` ko‘rinishida beriladi.
- **Bepul yetkazib berish / kuryer narxi / promo-kodlar:** `shop-data.js → settings`.
  Demo kodlar: `ALYSIA10` (−10%), `YASHIL50` (300 000 so‘mdan yuqori buyurtmaga −50 000).
- **Matnlar:** `assets/js/i18n.js`. Yangi matn qo‘shish uchun kalit yarating va HTML’da
  `data-i18n="kalit"` deb yozing.
- **Standart til:** `config.js → defaultLang`.

## Albatta almashtiring

Hozir saytda namuna ma’lumotlar turibdi:

- telefon, email (`config.js` va `server/.env`), manzil (`i18n.js → v.addressV`)
- do‘kon haqidagi faktlar (`about.html`: issiqxona, turlar soni, ish vaqti)
- mahsulot rasmlari Unsplash’dan yuklanmoqda — o‘z rasmlaringizni `assets/img/` ga joylang
- Payme fiskal chek uchun MXIK kodlari (`server/payme.js`)

## Qulayliklar va kirish imkoniyati

- Til va rejim sahifa chizilishidan **oldin** qo‘llanadi, shuning uchun ekran “miltillamaydi”
- `prefers-reduced-motion` qo‘llab-quvvatlanadi, fokus halqalari ko‘rinib turadi, ikonka-tugmalarda `aria-label` bor
- Savatcha bir nechta tab o‘rtasida sinxronlanadi
