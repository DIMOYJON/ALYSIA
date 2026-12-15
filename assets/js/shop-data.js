/*
 * ALYSIA — mahsulotlar katalogi va savdo sozlamalari.
 * Bu fayl ham brauzerda (window.ALYSIA_SHOP), ham serverda (require) ishlaydi,
 * shuning uchun narx va jami summa ikki joyda bir xil hisoblanadi.
 * Barcha narxlar butun sonlarda, SÖMDA. Payme uchun server tiyinga (×100) aylantiradi.
 *
 * !!! DIQQAT: quyidagi NARXLAR VAQTINCHALIK (namuna). Sotuvdan oldin har bir
 *     mahsulotning `price` qiymatini haqiqiy narxga almashtiring.
 *
 * Rasmlar: assets/img/<kod>.png (to‘liq), assets/img/thumb/<kod>.webp (kartochka uchun).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ALYSIA_SHOP = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var settings = {
    currency: 'UZS',
    freeDeliveryFrom: 500000,   // shu summadan boshlab yetkazib berish bepul
    deliveryFee: 30000,         // aks holda kuryer narxi
    // Promo-kodlar. percent — foiz, amount — qatʼiy summa, min — eng kam buyurtma
    promos: {
      ALYSIA10: { percent: 10 },
      YASHIL50: { amount: 50000, min: 300000 }
    }
  };

  // Hajm yozuvlari: [uz, en, zh]
  function vol(q, n) {
    var zh = q.replace(/ ml/g, ' 毫升').replace(/ g\b/g, ' 克');
    if (!n) return [q, q, zh];
    return [q + ' × ' + n + ' dona', q + ' × ' + n + ' pcs', zh + ' × ' + n];
  }
  function pcs(n) { return [n + ' ta mahsulot', n + ' items', n + ' 件套']; }

  var JXT = 'JING XIU TANG', OUPEI = 'OUPEI';

  /*
   * Teglar (filtrlar uchun):
   *   moist — namlantirish, antiage — ajinga qarshi, acne — yog‘li teri / husnbuzar,
   *   bright — yorqinlashtirish / dog‘lar, sensitive — sezgir teri,
   *   hairloss — soch to‘kilishiga qarshi, dandruff — kepak va qichishishga qarshi, set — to‘plam
   * cat: face | hair | body | masks | sets   (bosh sahifadagi toifa kartochkalari)
   * name/desc: [uz, en, zh]
   */
  var products = [
    /* ===================== JING XIU TANG — yuz ===================== */
    { id: 'a-101', brand: JXT, code: 'A-101', cat: 'face', imgs: ['a-101'], price: 100000, badge: 'new',
      tags: ['moist', 'sensitive'], vol: vol('60 g'),
      name: ['Aloe vera sovutuvçi va tinçlantiruvçi gel', 'Cooling & Soothing Aloe Vera Gel', '舒润清凉芦荟胶'],
      desc: ['Aloe, sentella (Centella asiatica) ekstrakti va natriy gialuronat bilan. Teri yuzasida yopişqoq iz qoldirmaydi, tez singadi, terini namlaydi va tiklaydi.',
             'With aloe, centella asiatica extract and sodium hyaluronate. Leaves no sticky film, absorbs quickly, and moisturises and restores the skin.',
             '含芦荟、积雪草提取物和透明质酸钠。不黏腻、吸收快，补水修护肌肤。'] },
    { id: 'a-103', brand: JXT, code: 'A-103', cat: 'face', imgs: ['a-103'], price: 100000,
      tags: ['antiage'], vol: vol('60 g'),
      name: ['Köz atrofi uçun ösimlik ekstraktli ajinga qarşi zardob', 'Herbal Anti-Wrinkle Eye Serum', '眼部植萃抗皱精华油'],
      desc: ['Turli ösimlik ekstraktlari asosida. Köz atrofidagi böşaşişni, köz osti xaltaçalarini va mayda ajinlarni kamaytiradi, qora doiralarni xiralaştiradi.',
             'A blend of plant extracts that reduces sagging, under-eye bags and fine lines around the eyes, and softens dark circles.',
             '多种植物提取物配方，改善眼周松弛、眼袋和细纹，淡化黑眼圈。'] },
    { id: 'a-105', brand: JXT, code: 'A-105', cat: 'face', imgs: ['a-105'], price: 100000,
      tags: ['moist'], vol: vol('100 g'),
      name: ['Aminokislotali çuqur tozalovçi yuz yuviş geli', 'Multi-Amino Acid Deep Cleansing Face Wash', '多重氨基酸净透洁面乳'],
      desc: ['15 xil aminokislotadan iborat formula terini çuqur tozalaydi va tirnamaydi. Köp va mayin köpik hosil qiladi, gialuron kislotasi esa kuçli namlaydi.',
             'A 15-amino-acid formula that cleans deeply without irritation, makes a rich soft lather, and hyaluronic acid keeps skin hydrated.',
             '15 种氨基酸配方，深层清洁不刺激，泡沫丰富绵密，透明质酸强效保湿。'] },
    { id: 'a-107', brand: JXT, code: 'A-107', cat: 'face', imgs: ['a-107'], price: 100000,
      tags: ['antiage'], vol: vol('7 ml', 5),
      name: ['PRP zardob oqsilli jonlantiruvçi essensiya', 'PRP Serum Protein Revitalising Essence', '血清蛋白活肤精华液'],
      desc: ['PRP zardob oqsili böyin terisini töldiradi va böyindagi ajinlarni kamaytiradi.',
             'PRP serum protein plumps the skin of the neck and reduces neck lines.',
             '血清蛋白充盈颈部肌肤，淡化颈纹。'] },
    { id: 'a-109', brand: JXT, code: 'A-109', cat: 'face', imgs: ['a-109'], price: 100000,
      tags: ['acne', 'sensitive'], vol: vol('100 g'),
      name: ['Oltingugurt va ilon öti ekstraktli yoğni nazorat qiluvçi yuz yuviş geli', 'Sulphur & Snake Gall Oil-Control Face Wash', '硫磺蛇胆控油净颜洁面乳'],
      desc: ['Asosiy tarkibi — ilon öti va oltingugurt; niatsinamid va sentella bilan boyitilgan. Teşiklarni tozalaydi, yoğni nazorat qiladi. Yoğli va sezgir teri uçun.',
             'Built on snake gall and sulphur, enriched with niacinamide and centella. Clears pores and controls oil. For oily and sensitive skin.',
             '以蛇胆和硫磺为主要成分，添加烟酰胺与积雪草。净澈毛孔、控油。适合油性及敏感肌。'] },
    { id: 'a-111', brand: JXT, code: 'A-111', cat: 'face', imgs: ['a-111'], price: 100000,
      tags: ['antiage', 'moist'], vol: vol('30 ml'),
      name: ['Rekombinant kollagenli taranglaştiruvçi essensiya', 'Recombinant Collagen Firming Essence', '重组胶原蛋白紧致精华乳'],
      desc: ['Kiçik molekulali kollagen terining çuqur qatlamlariga tez singadi, niatsinamid kollagen sintezini rağbatlantiradi. Kundalik parvariş yoki makiyaj ostiga.',
             'Small-molecule collagen sinks in quickly while niacinamide supports collagen synthesis. For daily care or under make-up.',
             '小分子胶原蛋白快速渗透，烟酰胺促进胶原合成。可日常护理或作妆前打底。'] },
    { id: 'a-115', brand: JXT, code: 'A-115', cat: 'face', imgs: ['a-115'], price: 100000,
      tags: ['moist'], vol: vol('500 ml'),
      name: ['Yengil quyoşdan himoya kremi SPF37 PA++', 'Light Watery Sunscreen SPF37 PA++', '水感清透防晒霜 SPF37 PA++'],
      desc: ['Suvli tuzilişga ega yengil krem. Zararli nurlanişning barça töğinlaridan himoya qiladi, terini parvariş qiladi, nafas oluvçi va yopişqoq emas.',
             'A light, watery cream that protects across the UV spectrum, cares for the skin, and stays breathable and non-sticky.',
             '水感轻薄质地，全波段防护，同时养护肌肤，透气不黏腻。'] },
    { id: 'a-116', brand: JXT, code: 'A-116', cat: 'face', imgs: ['a-116'], price: 100000,
      tags: ['sensitive', 'moist'], vol: vol('30 g'),
      name: ['Baihuafang qizil bisabololli tinçlantiruvçi essensiya-emulsiya', 'Baihuafang Bisabolol Soothing Essence Emulsion', '佰花方红没药醇精华乳'],
      desc: ['Yuqori konsentratsiyali bisabolol terini tinçlantiradi, niatsinamid rangini yorqinlaştiradi, skvalan namlaydi, ektoin quruqlik, qiçişiş va qizarişni kamaytiradi. Sezgir teri uçun.',
             'High-strength bisabolol calms, niacinamide brightens, squalane moisturises and ectoin eases dryness, itching and redness. For sensitive skin.',
             '高浓度红没药醇舒缓肌肤，烟酰胺提亮，角鲨烷保湿，依克多因缓解干燥、瘙痒和泛红。适合敏感肌。'] },
    { id: 'a-120', brand: JXT, code: 'A-120', cat: 'face', imgs: ['a-120'], price: 100000,
      tags: ['moist', 'sensitive'], vol: vol('100 g'),
      name: ['Baihuafang namlovçi va tozalovçi yuz yuviş geli', 'Baihuafang Purifying & Moisturising Cleanser', '佰花方净颜补水洁面乳'],
      desc: ['Aminokislotalar va niatsinamid bilan. Çuqur tozalaydi, lekin lipid himoya qatlamiga zarar yetkazmaydi; yuvgandan keyin teri tortişmaydi. Spirt va oğir metallarsiz.',
             'With amino acids and niacinamide. Cleans deeply without harming the lipid barrier, so skin never feels tight. Alcohol- and heavy-metal-free.',
             '含氨基酸和烟酰胺。深层清洁不伤皮脂膜，洗后不紧绷。不含酒精和重金属。'] },
    { id: 'a-124', brand: JXT, code: 'A-124', cat: 'face', imgs: ['a-124'], price: 100000,
      tags: ['sensitive', 'moist'], vol: vol('90 ml'),
      name: ['Baihuafang qizil bisabololli tinçlantiruvçi essensiya suvi', 'Baihuafang Bisabolol Soothing Essence Water', '佰花方红没药醇舒缓精华水'],
      desc: ['Bisabolol, dikaliy glitsirrizat va past molekulali natriy gialuronat. Sezgir terini tez tiklaydi, uzoq namlaydi. Alohida yoki boşqa vositalar bilan qöllaş mumkin.',
             'Bisabolol, dipotassium glycyrrhizate and low-molecular sodium hyaluronate quickly restore sensitive skin and hydrate for hours. Use alone or under other products.',
             '红没药醇、甘草酸二钾与小分子透明质酸钠，快速修护敏感肌，持久保湿。可单用或叠加使用。'] },
    { id: 'a-125', brand: JXT, code: 'A-125', cat: 'face', imgs: ['a-125'], price: 100000,
      tags: ['moist', 'sensitive'], vol: vol('90 ml'),
      name: ['Baihuafang namlovçi tinçlantiruvçi essensiya sprey', 'Baihuafang Moisturising Soothing Spray', '佰花方补水舒缓保湿喷雾'],
      desc: ['Dengiz suvi, pantenol va natriy gialuronat asosida, teri bilan bir xil osmotik bosim va pH. Terini yumşatadi, namlaydi va namlikni saqlab turadi.',
             'Sea water, panthenol and sodium hyaluronate at skin-matched osmotic pressure and pH. Softens, hydrates and locks in moisture.',
             '以海水、泛醇和透明质酸钠为主，渗透压与 pH 贴近肌肤。柔润肌肤、补水锁水。'] },
    { id: 'a-126', brand: JXT, code: 'A-126', cat: 'face', imgs: ['a-126'], price: 100000,
      tags: ['antiage'], vol: vol('20 g'),
      name: ['Baihuafang retinolli köz kremi (II-tur)', 'Baihuafang Retinol Eye Cream (Type II)', '佰花方视黄醇眼霜（II 型）'],
      desc: ['Retinol, kofein va asetil geksapeptid-8 köz atrofidagi mayda ajinlarni kamaytiradi va qayta paydo böliş oldini oladi. Keramik massaj uçi singişni yaxşilaydi.',
             'Retinol, caffeine and acetyl hexapeptide-8 reduce fine lines around the eyes and help keep them away. The ceramic massage tip aids absorption.',
             '视黄醇、咖啡因与乙酰基六肽-8 淡化眼周细纹并预防再生，陶瓷按摩头促进吸收。'] },

    /* ===================== JING XIU TANG — niqob ===================== */
    { id: 'a-104', brand: JXT, code: 'A-104', cat: 'masks', imgs: ['a-104'], price: 100000,
      tags: ['moist'], vol: vol('25 ml', 5),
      name: ['12 qatlamli gialuron kislotali yuz niqobi', 'Twelve Hyaluronic Acid Hydrating Mask', '十二重玻尿酸补水面膜'],
      desc: ['Köplab namlovçi va oziqlantiruvçi komponentlar. Qörğoşin va boşqa oğir metallar, gormonlar, lyuminessent qöşimçalar va parabenlarsiz.',
             'Packed with hydrating and nourishing ingredients. Free from lead and other heavy metals, hormones, fluorescent agents and parabens.',
             '富含多重补水滋养成分。不含铅等重金属、激素、荧光剂和防腐剂尼泊金酯。'] },

    /* ===================== JING XIU TANG — soch ===================== */
    { id: 'a-106', brand: JXT, code: 'A-106', cat: 'hair', imgs: ['a-106'], price: 100000,
      tags: [], vol: vol('200 g'),
      name: ['Ösimlik asosidagi soç konditsioneri', 'Herbal Hair Conditioner', '草本护发素'],
      desc: ['Çinnigul moyi, makadamiya yoği va yana 16 ösimlik ekstrakti. Silikon moyi, gormon va lanolinsiz. Soçni yumşatadi, namlaydi, yoqimli hid qoldiradi.',
             'Clove oil, macadamia oil and 16 more plant extracts. No silicone oil, hormones or lanolin. Softens and moisturises hair with a light natural scent.',
             '丁香油、夏威夷果油及 16 种植物提取物。不含硅油、激素和羊毛脂。柔顺滋润，留香自然。'] },
    { id: 'a-110', brand: JXT, code: 'A-110', cat: 'hair', imgs: ['a-110'], price: 100000,
      tags: [], vol: vol('350 g'),
      name: ['Peptid va keratinli şikastlangan soçlarni tiklovçi krem', 'Polypeptide Keratin Repair Hair Cream', '多肽角蛋白焦发赋活霜'],
      desc: ['Keratin va peptidlar soçni bevosita oziqlantiradi, quruq va dağal soçlarni tiklaydi, sinuvçanlikni kamaytirib, yaltiroqlik va silliqlik beradi.',
             'Keratin and peptides feed the hair directly, repair dry, rough lengths and reduce breakage for shine and smoothness.',
             '角蛋白与多肽直达发丝，修护干枯毛躁，减少断裂，柔亮顺滑。'] },
    { id: 'a-112', brand: JXT, code: 'A-112', cat: 'hair', imgs: ['a-112'], price: 100000,
      tags: [], vol: vol('320 ml'),
      name: ['Yoğni nazorat qiluvçi, hajm beruvçi va silliqlovçi şampun', 'Oil-Control Volumising & Silky Shampoo', '控油蓬松柔顺洗发水'],
      desc: ['Patentlangan formula: ku-şen va he shou wu ekstraktlari, kokosamid va gidrolizlangan keratin. Çuqur tozalaydi, yoğ ajralişini nazorat qiladi va namlaydi.',
             'Patented formula with sophora and he shou wu extracts, cocamide and hydrolysed keratin. Cleans deeply, controls oil and moisturises.',
             '专利配方，含苦参、何首乌提取物、椰油酰胺及水解角蛋白。深层清洁、控油、滋润。'] },
    { id: 'a-113', brand: JXT, code: 'A-113', cat: 'hair', imgs: ['a-113'], price: 100000,
      tags: ['dandruff'], vol: vol('500 ml'),
      name: ['Soç ildizlarini çuqur tozalovçi, qiçişişga qarşi şampun', 'Deep Root-Cleansing Anti-Itch Shampoo', '毛囊净澈止痒洗发水'],
      desc: ['Forsythia mevasi, yovvoyi kudzu va anemarrhena ildizi bilan. Ortiqça yoğ va kepakni ketkazadi, boş terisi qiçişişini kamaytiradi.',
             'With forsythia fruit, wild kudzu and anemarrhena root. Lifts excess oil and dandruff and calms an itchy scalp.',
             '含连翘、野葛根和知母根。去除多余油脂与头屑，缓解头皮瘙痒。'] },
    { id: 'a-114', brand: JXT, code: 'A-114', cat: 'hair', imgs: ['a-114'], price: 100000,
      tags: ['hairloss'], vol: null,
      name: ['Zaʼfaronli parvarişlovçi, sinişga qarşi şampun', 'Saffron Nourishing Anti-Breakage Shampoo', '藏红花养护防断洗发水'],
      desc: ['5 ta kuçli ösimlik komponenti — gentiana ildizi, viteks, he shou wu, forsythia va kokosamid. Soç ildizlarini oziqlantiradi, kuçsiz soçlarni mustahkamlaydi.',
             'Five strong botanicals — gentian root, vitex, he shou wu, forsythia and cocamide — feed the roots and strengthen weak, brittle hair.',
             '龙胆根、蔓荆子、何首乌、连翘与椰油酰胺五重植萃，滋养发根，强韧脆弱发丝。'] },
    { id: 'a-118', brand: JXT, code: 'A-118', cat: 'hair', imgs: ['a-118'], price: 100000,
      tags: ['hairloss', 'dandruff'], vol: vol('500 ml'),
      name: ['He shou wu (Fo-ti) bilan soçni mustahkamlovçi şampun', 'He Shou Wu Strengthening Anti-Breakage Shampoo', '何首乌强韧防断洗发水'],
      desc: ['He shou wu, forsythia, viteks, kudzu, gentiana va anemarrhena ekstraktlari. Soç follikulalarini himoya qiladi, ildizlarni mustahkamlaydi, yoğni nazorat qiladi va kepakni yöq qiladi.',
             'He shou wu, forsythia, vitex, kudzu, gentian and anemarrhena. Protects follicles, strengthens roots, controls oil and clears dandruff.',
             '何首乌、连翘、蔓荆子、葛根、龙胆与知母提取物。呵护毛囊、强韧发根、控油去屑。'] },
    { id: 'a-121', brand: JXT, code: 'A-121', cat: 'hair', imgs: ['a-121'], price: 100000,
      tags: ['hairloss', 'dandruff'], vol: vol('270 ml'),
      name: ['Ösimlik ekstraktli soç tökilişiga qarşi essensiyali şampun', 'Herbal Anti-Hair-Loss Essence Shampoo', '植萃防脱精华洗发水'],
      desc: ['Platiklad bargi, he shou wu, sarimsoq, fengweicao va danggui. Soç tökilişini oldini oladi, ösişini rağbatlantiradi. Silikon, oğir metallar va mineral moysiz.',
             'Arborvitae leaf, he shou wu, garlic, pteris and dong quai. Helps prevent hair loss and encourages growth. No silicone, heavy metals or mineral oil.',
             '侧柏叶、何首乌、大蒜、凤尾草与当归。防脱育发。不含硅油、重金属和矿物油。'] },
    { id: 'a-122', brand: JXT, code: 'A-122', cat: 'hair', imgs: ['a-122'], price: 100000,
      tags: ['hairloss'], vol: vol('500 ml'),
      name: ['Ösimlik ekstraktli soç tökilişiga qarşi şampun', 'Herbal Anti-Hair-Loss Shampoo', '侧柏叶防脱洗发水'],
      desc: ['Platiklad bargi, he shou wu, sarimsoq, fengweicao va danggui asosida. Soç ildizlarini mustahkamlaydi; silikonsiz formula boş terisini bezovta qilmaydi.',
             'Arborvitae leaf, he shou wu, garlic, pteris and dong quai strengthen the roots. The silicone-free formula is gentle on the scalp.',
             '侧柏叶、何首乌、大蒜、凤尾草与当归，强韧发根；无硅油配方，不刺激头皮。'] },

    /* ===================== JING XIU TANG — tana ===================== */
    { id: 'a-102', brand: JXT, code: 'A-102', cat: 'body', imgs: ['a-102'], price: 100000,
      tags: ['sensitive'], vol: vol('60 g'),
      name: ['Kameliya gulidan yumşoq depilyatsiya kremi', 'Camellia Gentle Hair Removal Cream', '山茶花温和脱毛膏'],
      desc: ['Sentella, kameliya va ku-şen ekstraktlari. Tuklarni olib taşlash bilan birga tuk ildizlarini muvozanatlaydi. Jarayon xavfsiz va oğriqsiz.',
             'With centella, camellia and sophora extracts. Removes hair while balancing the follicles. Safe and painless.',
             '含积雪草、山茶花与苦参提取物。脱毛同时平衡毛囊，安全无痛。'] },
    { id: 'a-108', brand: JXT, code: 'A-108', cat: 'body', imgs: ['a-108'], price: 100000,
      tags: ['bright', 'moist'], vol: vol('100 g'),
      name: ['Niatsinamidli yorqinlaştiruvçi tana losoni', 'Niacinamide Brightening Body Lotion', '烟酰胺光感身体乳'],
      desc: ['Niatsinamid, sentella, ku-şen, bambuk ildizi va olovli buta ekstraktlari. Terini namlaydi, tiklaydi va rangini yorqinlaştiradi. Suvli, yopişqoq emas.',
             'Niacinamide with centella, sophora, bamboo root and firethorn. Moisturises, restores and brightens. Watery and never sticky.',
             '烟酰胺搭配积雪草、苦参、竹根与火棘提取物。滋润修护、提亮肤色，水润不黏。'] },
    { id: 'a-117', brand: JXT, code: 'A-117', cat: 'body', imgs: ['a-117'], price: 100000,
      tags: ['acne'], vol: vol('500 ml'),
      name: ['Oltingugurtli, kanaga qarşi tozalovçi duş geli', 'Sulphur Anti-Mite Cleansing Shower Gel', '硫磺除螨净肤沐浴露'],
      desc: ['Oltingugurt, ku-şen, geranium, portulak, aloe va romaşka. Demodeksga qarşi, teşiklarni tozalaydi, qiçişişni kamaytiradi, yoğni nazorat qiladi va husnbuzarlarni kamaytiradi.',
             'Sulphur with sophora, geranium, purslane, aloe and chamomile. Targets demodex mites, clears pores, eases itching, controls oil and reduces breakouts.',
             '硫磺搭配苦参、天竺葵、马齿苋、芦荟与洋甘菊。除螨净透毛孔，止痒控油，改善痘痘。'] },
    { id: 'a-119', brand: JXT, code: 'A-119', cat: 'body', imgs: ['a-119'], price: 100000,
      tags: ['sensitive'], vol: vol('500 ml'),
      name: ['Astragal (huang qi) ekstraktli qiçişişga qarşi duş geli', 'Astragalus Anti-Itch Shower Gel', '黄芪止痒沐浴露'],
      desc: ['Astragal, kokos amidi, ku-şen va stefaniya ekstraktlari. Teşiklarni tozalaydi, qiçişişni kamaytiradi, ter hidini yöq qiladi; oson yuviladi.',
             'Astragalus, cocamide, sophora and stephania. Clears pores, calms itching and removes sweat odour; rinses off easily.',
             '黄芪、椰油酰胺、苦参与粉防己提取物。净透毛孔、止痒去汗味，易冲洗。'] },

    /* ===================== JING XIU TANG — to‘plam ===================== */
    { id: 'a-123', brand: JXT, code: 'A-123', cat: 'sets', imgs: ['a-123'], price: 200000,
      tags: ['set', 'hairloss'], vol: vol('380 ml + 380 ml'),
      name: ['Boş terisi parvariş töplami (2 ta şampun)', 'Herbal Scalp Care Duo (2 shampoos)', '百草头皮护理套装（2 瓶）'],
      desc: ['Sapindus, platiklad bargi, he shou wu, pion, ku-şen, jenşen va qora lingzhi. Avval birinçi şampun bilan tozalang, keyin ikkinçisi bilan oziqlantiring.',
             'Soapberry, arborvitae, he shou wu, peony, sophora, ginseng and black lingzhi. Wash first with the cleansing shampoo, then with the nourishing one.',
             '无患子、侧柏叶、何首乌、牡丹、苦参、人参与黑灵芝。先用洁净洗发水，再用滋养洗发水。'] },

    /* ===================== OUPEI ===================== */
    { id: 'oupei-silk-mask', brand: OUPEI, code: 'OUPEI', cat: 'masks', imgs: ['o-106', 'o-101'], price: 100000, badge: 'new',
      tags: ['moist'], vol: vol('30 ml', 10),
      name: ['Çuqur namlovçi körinmas ipak niqob', 'Deep Hydrating Invisible Silk Mask', '欧佩深层补水隐形蚕丝面膜'],
      desc: ['Natriy gialuronat va sentella, çoy bargi, şirinmiya ekstraktlari. Uzoq namlaydi, quruqlikni ketkazadi, teri rangini yorqinlaştiradi. Barça teri turlariga, ayniqsa quruq teriga.',
             'Sodium hyaluronate with centella, tea leaf and liquorice. Long-lasting hydration, eases dryness and brightens. For all skin types, especially dry.',
             '透明质酸钠搭配积雪草、茶叶、甘草提取物。持久保湿、改善干燥、提亮肤色。适合所有肤质，尤其干性肌。'] },
    { id: 'o-102', brand: OUPEI, code: 'OUPEI', cat: 'hair', imgs: ['o-102'], price: 100000,
      tags: ['dandruff'], vol: vol('550 ml'),
      name: ['Kepakka qarşi xuşböy şampun (atirgul)', 'Anti-Dandruff Oil-Control Fragrance Shampoo', '欧佩清爽去屑控油香氛洗发水'],
      desc: ['Atirgul suvi, gidrolizlangan keratin, skvalan, kalendula va marvarid. Kepakni va qiçişişni kamaytiradi, soçni mustahkamlaydi, uzoq atirgul hidi qoldiradi.',
             'Rose water, hydrolysed keratin, squalane, calendula and pearl. Reduces dandruff and itch, strengthens hair and leaves a lasting rose scent.',
             '玫瑰水、水解角蛋白、角鲨烷、金盏花与珍珠。去屑止痒、强韧发丝，玫瑰香氛持久。'] },
    { id: 'oupei-gold-collagen', brand: OUPEI, code: 'OUPEI', cat: 'sets', imgs: ['o-103', 'o-117'], price: 400000,
      tags: ['set', 'antiage', 'moist'], vol: vol('120 ml + 120 ml'),
      name: ['Ikki karra oltin kollagenli suv va emulsiya töplami', 'Double Gold Collagen Toner & Lotion Set', '欧佩双重金箔胶原紧致水乳套装'],
      desc: ['Gidrolizlangan kollagen va ösimlik oqsili, hamamelis suvi, avokado moyi, bisabolol va salyangoz filtrati. Ajinlarga qarşi tonik va namlovçi emulsiya — 2 bosqiçli parvariş.',
             'Hydrolysed collagen and plant protein with witch hazel, avocado oil, bisabolol and snail filtrate. An anti-wrinkle toner and a moisturising lotion in two steps.',
             '水解胶原蛋白与植物蛋白，搭配金缕梅水、牛油果油、红没药醇和蜗牛滤液。抗皱爽肤水 + 保湿乳，两步护理。'] },
    { id: 'oupei-witch-hazel', brand: OUPEI, code: 'OP0324', cat: 'sets', imgs: ['o-123', 'o-115'], price: 400000,
      tags: ['set', 'acne', 'sensitive'], vol: pcs(3),
      name: ['Hamamelisli husnbuzarga qarşi töplam', 'Witch Hazel Acne Treatment Set', '欧佩金缕梅祛痘美肌套装'],
      desc: ['Tozalovçi gel, tiklovçi essensiya va husnbuzarga qarşi krem. Hamamelis, guava, kungaboqar yoği va niatsinamid yoğni nazorat qiladi, teşiklarni toraytiradi. Yoğli va sezgir teri uçun.',
             'Cleansing gel, recovery essence and anti-acne cream. Witch hazel, guava, sunflower oil and niacinamide control oil and tighten pores. For oily and sensitive skin.',
             '洁面凝胶、修护精华与祛痘霜。金缕梅、番石榴、葵花籽油与烟酰胺控油收毛孔。适合油性及敏感肌。'] },
    { id: 'oupei-white-tea', brand: OUPEI, code: 'OUPEI', cat: 'sets', imgs: ['o-124', 'o-108'], price: 500000,
      tags: ['set', 'antiage', 'bright'], vol: pcs(6),
      name: ['Oq çoy va reyşi ekstraktli töplam', 'White Tea & Reishi 6-Piece Set', '欧佩白茶灵芝六件套'],
      desc: ['Tozalovçi, tonik, essensiya, köz kremi, emulsiya va krem. Reyşi, niatsinamid va asetil geksapeptid-8 terini taranglaştiradi, yorqinlaştiradi va ajinlarni kamaytiradi.',
             'Cleanser, toner, essence, eye cream, lotion and cream. Reishi, niacinamide and acetyl hexapeptide-8 firm, brighten and smooth lines.',
             '洁面、爽肤水、精华、眼霜、乳液和面霜。灵芝、烟酰胺与乙酰基六肽-8 紧致、提亮、淡纹。'] },
    { id: 'oupei-ginseng', brand: OUPEI, code: 'OUPEI', cat: 'sets', imgs: ['o-104', 'o-119'], price: 500000,
      tags: ['set', 'antiage', 'moist'], vol: pcs(6),
      name: ['Jenşenli premium töplam', 'Ginseng Premium 6-Piece Set', '欧佩人参臻养六件套'],
      desc: ['Jenşen ekstrakti, niatsinamid, astaksantin, Durvillea suvöti va 3-O-etil askorbin kislotasi. Terini oziqlantiradi, taranglaştiradi va tonini tekislaydi.',
             'Ginseng, niacinamide, astaxanthin, Durvillea seaweed and 3-O-ethyl ascorbic acid nourish, firm and even the skin tone.',
             '人参、烟酰胺、虾青素、南极海带与 3-O-乙基抗坏血酸，滋养紧致、匀净肤色。'] },
    { id: 'oupei-luxury-8', brand: OUPEI, code: 'OUPEI', cat: 'sets', imgs: ['o-107'], price: 500000,
      tags: ['set', 'antiage', 'bright'], vol: pcs(8),
      name: ['Yorqinlik va lifting uçun hashamatli töplam', 'Luxury Radiance & Lifting 8-Piece Set', '欧佩奢润亮采提拉八件套'],
      desc: ['Fransiya va AQSh ingrediyentlari, 3-O-etil askorbin kislotasi va natriy gialuronat. 8 bosqiç: tozalaş, tonik, zardob, köz kremi, emulsiya, krem, mini-zardob va niqob.',
             'French and US ingredients with 3-O-ethyl ascorbic acid and sodium hyaluronate. Eight steps: cleanser, toner, serum, eye cream, lotion, cream, mini-serum and mask.',
             '法国与美国进口成分，含 3-O-乙基抗坏血酸与透明质酸钠。八步：洁面、爽肤水、精华、眼霜、乳液、面霜、迷你精华、面膜。'] },
    { id: 'oupei-op1153', brand: OUPEI, code: 'OP1153', cat: 'sets', imgs: ['o-109'], price: 500000,
      tags: ['set', 'antiage', 'moist'], vol: pcs(6),
      name: ['Jenşen va kollagen sovğa töplami', 'Ginseng Double-Protection Collagen Gift Set', '欧佩人参双重胶原弹润礼盒'],
      desc: ['Eruvçan va gidrolizlangan kollagen, salyangoz filtrati va C vitamini. Tozalovçi, tonik, köz kremi, emulsiya, krem va BB-krem.',
             'Soluble and hydrolysed collagen, snail filtrate and vitamin C. Cleanser, toner, eye cream, lotion, cream and BB cream.',
             '可溶性与水解胶原蛋白、蜗牛滤液和维生素 C。洁面、爽肤水、眼霜、乳液、面霜和 BB 霜。'] },
    { id: 'oupei-8d-hyaluronic', brand: OUPEI, code: 'OUPEI', cat: 'sets', imgs: ['o-110'], price: 400000,
      tags: ['set', 'moist'], vol: pcs(5),
      name: ['8D gialuron kislotali intensiv namlovçi töplam', '8D Hyaluronic Acid Intensive Hydration Set', '欧佩 8D 玻尿酸深层补水套装'],
      desc: ['8 xil gialuron kislotasi, niatsinamid, skvalan, bisabolol va asetil geksapeptid-8. Yuzadan çuqur qatlamgaça namlaydi: tozalaş, tonik, essensiya, losyon, krem.',
             'Eight forms of hyaluronic acid with niacinamide, squalane, bisabolol and acetyl hexapeptide-8. Hydrates layer by layer: cleanser, toner, essence, lotion, cream.',
             '8 种玻尿酸搭配烟酰胺、角鲨烷、红没药醇与乙酰基六肽-8，层层补水：洁面、爽肤水、精华、乳液、面霜。'] },
    { id: 'oupei-hyaluronic-6', brand: OUPEI, code: 'OUPEI', cat: 'sets', imgs: ['o-111'], price: 500000,
      tags: ['set', 'moist', 'antiage'], vol: pcs(6),
      name: ['Gialuron kislotali namlovçi töplam 6 in 1', 'Hyaluronic Acid Moisturising 6-in-1 Set', '欧佩玻尿酸水润六件套'],
      desc: ['Skvalan, natriy gialuronat, retinol palmitat, trehaloza va betain. Quruq va suvsizlangan teri uçun: tozalaş, tonik, zardob, losyon, krem va BB-krem.',
             'Squalane, sodium hyaluronate, retinyl palmitate, trehalose and betaine. For dry, dehydrated skin: cleanser, toner, serum, lotion, cream and BB cream.',
             '角鲨烷、透明质酸钠、视黄醇棕榈酸酯、海藻糖与甜菜碱。适合干燥缺水肌：洁面、爽肤水、精华、乳液、面霜、BB 霜。'] },
    { id: 'aopei-men', brand: 'AOPEI', code: 'AOPEI MEN', cat: 'sets', imgs: ['o-112'], price: 200000,
      tags: ['set', 'moist'], vol: vol('100 g + 110 ml'),
      name: ['Erkaklar uçun namlovçi va tozalovçi töplam', 'Men’s Moisturising & Cleansing Set', '男士保湿洁面套装'],
      desc: ['Tetiklaştiruvçi yuz yuviş vositasi (100 g) va namlovçi emulsiya (110 ml). Teşiklarni tozalaydi, ortiqça yoğni ketkazadi, namlikni ushlab turadi. Har kuni uçun.',
             'Refreshing face wash (100 g) and moisturising emulsion (110 ml). Clears pores, removes excess oil and holds moisture. For daily use.',
             '清爽洁面乳（100 克）与保湿乳液（110 毫升）。净透毛孔、去油锁水，适合日常使用。'] },
    { id: 'oupei-pore-3', brand: OUPEI, code: 'OUPEI', cat: 'sets', imgs: ['o-113'], price: 300000,
      tags: ['set', 'acne'], vol: pcs(3),
      name: ['Qora nuqta va teşiklarni tozalovçi töplam', 'Blackhead & Pore Deep-Clean 3-Piece Set', '欧佩去黑头净毛孔三件套'],
      desc: ['Qora nuqtalarni eritadigan losyon, kömirli burun niqobi va teşiklarni toraytiruvçi zardob (hamamelis bilan). Yoğli va aralaş teri uçun.',
             'A blackhead-dissolving lotion, a charcoal nose mask and a pore-tightening serum with witch hazel. For oily and combination skin.',
             '黑头溶解液、竹炭鼻膜与金缕梅收缩毛孔精华。适合油性及混合性肌肤。'] },
    { id: 'oupei-aloe-5', brand: OUPEI, code: 'OUPEI', cat: 'sets', imgs: ['o-114'], price: 400000,
      tags: ['set', 'moist', 'sensitive'], vol: pcs(5),
      name: ['Aloe ekstraktli namlovçi töplam', 'Aloe Vera Moisturising 5-Piece Set', '欧佩芦荟保湿五件套'],
      desc: ['94% Kurasao aloe vera şarbati va trehaloza. Xira, quruq, dağal va sezgir teri uçun: kuçli namlaydi, tortişişni ketkazadi, terini yumşoq qiladi.',
             '94% Curaçao aloe vera juice with trehalose. For dull, dry, rough and sensitive skin: deep hydration, no tightness, softer skin.',
             '94% 库拉索芦荟汁搭配海藻糖。适合暗沉、干燥、粗糙及敏感肌：深层补水、告别紧绷、肌肤柔软。'] },
    { id: 'oupei-multi-peptide', brand: OUPEI, code: 'OP1780', cat: 'sets', imgs: ['o-118'], price: 500000,
      tags: ['set', 'antiage', 'moist'], vol: pcs(6),
      name: ['Multi-peptide ajinga qarşi töplam 6 in 1', 'Multi-Peptide Anti-Ageing 6-in-1 Set', '欧佩多肽抗皱补水六件套'],
      desc: ['Bozvelin, ektoin, skvalan, mikrosuvötlar va kofein. Himoya, ajinga qarşi va namlantiriş: köpik, tonik, emulsiya, ajinga qarşi krem, BB-krem va massaj kremi.',
             'Boswellin, ectoin, squalane, microalgae and caffeine for protection, anti-ageing and hydration: foam, toner, lotion, wrinkle cream, BB cream and massage cream.',
             '乳香提取物、依克多因、角鲨烷、微藻与咖啡因，防护抗皱补水：洁面泡沫、爽肤水、乳液、抗皱霜、BB 霜和按摩霜。'] },
    { id: 'oupei-whitening-3', brand: OUPEI, code: 'OUPEI', cat: 'sets', imgs: ['o-120'], price: 300000,
      tags: ['set', 'bright'], vol: pcs(3),
      name: ['Oqartiruvçi va sepkilga qarşi töplam', 'Whitening & Freckle-Removal 3-Piece Set', '欧佩美白祛斑三件套'],
      desc: ['Niqob, dağlarga qarşi krem va zardob. Niatsinamid, arbutin va 3-O-etil askorbin kislotasi pigmentatsiyaga uç bosqiçda taʼsir qiladi, teri tonini tekislaydi.',
             'Mask, spot cream and serum. Niacinamide, arbutin and 3-O-ethyl ascorbic acid work on pigmentation in three stages for a more even tone.',
             '面膜、祛斑霜与精华。烟酰胺、熊果苷与 3-O-乙基抗坏血酸三重作用于色素，均匀肤色。'] },
    { id: 'oupei-crystal-6', brand: OUPEI, code: 'OUPEI', cat: 'sets', imgs: ['o-121'], price: 500000,
      tags: ['set', 'antiage', 'bright'], vol: pcs(6),
      name: ['Tiniq va tarang teri uçun yaşartiruvçi töplam', 'Crystal Through Firming & Rejuvenating 6-Piece Set', '欧佩晶透紧致焕颜六件套'],
      desc: ['Eruvçan kollagen, skvalan va arbutin. Xira teri, ajinlar va elastiklik yöqotilişiga qarşi: tozalaş, tonik, zardob, emulsiya, ajinga qarşi krem va BB-krem. 30+ yoş uçun.',
             'Soluble collagen, squalane and arbutin against dullness, lines and loss of firmness: cleanser, toner, serum, lotion, wrinkle cream and BB cream. For 30+.',
             '可溶性胶原蛋白、角鲨烷与熊果苷，改善暗沉、皱纹与松弛：洁面、爽肤水、精华、乳液、抗皱霜、BB 霜。适合 30+。'] },

    /* ===================== OKADY (OUPEI) ===================== */
    { id: 'okady-crystal-14', brand: 'OKADY', code: 'OP0514', cat: 'sets', imgs: ['o-105', 'o-122'], price: 600000,
      tags: ['set', 'bright'], vol: pcs(14),
      name: ['Kristal zardobli yorqinlaştiruvçi töplam', 'Crystal Serum Brightening & Tone-Evening Set', '欧佩水晶精华美白匀肤套装'],
      desc: ['Niatsinamid, 3-O-etil askorbin kislotasi, glabridin (şirinmiya), aloe vera va ampulalardagi sof C vitamini. Pigment dağlarini oqartiradi, tonni tekislaydi.',
             'Niacinamide, 3-O-ethyl ascorbic acid, glabridin (liquorice), aloe vera and pure vitamin C in ampoules lighten pigment spots and even the tone.',
             '烟酰胺、3-O-乙基抗坏血酸、光甘草定、芦荟与安瓶纯维 C，淡化色斑、均匀肤色。'] },
    { id: 'okady-whiten-377', brand: 'OKADY', code: 'OP1086', cat: 'sets', imgs: ['o-116'], price: 600000,
      tags: ['set', 'bright', 'moist'], vol: pcs(6),
      name: ['377 kompleksli dağlarga qarşi yorqinlaştiruvçi töplam', '377 Whitening & Spot-Removing Set', '377 美白淡斑礼盒'],
      desc: ['Namlovçi tonik (80 ml), losyon (120 ml), tozalovçi krem (100 ml), essensiya (3 ml × 6), krem (35 g) va zardob (1,5 ml × 6). Pigmentatsiyani oqartiradi, tonni tekislaydi.',
             'Toner (80 ml), lotion (120 ml), cleansing cream (100 ml), essence (3 ml × 6), cream (35 g) and serum (1.5 ml × 6). Lightens pigmentation and evens the tone.',
             '爽肤水（80 毫升）、乳液（120 毫升）、洁面乳（100 毫升）、精华（3 毫升 × 6）、面霜（35 克）和精华液（1.5 毫升 × 6）。淡化色素，均匀肤色。'] }
  ];

  // Ichki maydonlarni to‘ldirish: rasm yo‘llari va savatcha uchun yagona variant
  products.forEach(function (p) {
    p.img = 'assets/img/' + p.imgs[0] + '.png';
    p.thumb = 'assets/img/thumb/' + p.imgs[0] + '.webp';
    p.gallery = p.imgs.map(function (k) { return { src: 'assets/img/' + k + '.png', thumb: 'assets/img/thumb/' + k + '.webp' }; });
    p.variants = [{ size: 0, price: p.price, was: p.was }];
    var bt = 'brand-' + ({ 'JING XIU TANG': 'jxt', 'OUPEI': 'oupei', 'OKADY': 'okady', 'AOPEI': 'oupei' }[p.brand] || 'other');
    if (p.tags.indexOf(bt) < 0) p.tags.push(bt);
  });

  // Bosh sahifadagi toifa kartochkalari → shop.html?cat=...
  var categories = {};
  products.forEach(function (p) { (categories[p.cat] = categories[p.cat] || []).push(p.id); });

  function byId(id) {
    for (var i = 0; i < products.length; i++) if (products[i].id === id) return products[i];
    return null;
  }

  function variantOf(p, v) {
    v = Number(v);
    if (!p) return null;
    if (isNaN(v) || !p.variants[v]) v = p.defaultVariant || 0;
    return { index: v, size: p.variants[v].size, price: p.variants[v].price, was: p.variants[v].was };
  }

  /*
   * Savatça jamini hisoblash. Server ham aynan şu funksiyadan foydalanadi —
   * brauzerdan kelgan narxga heçqaçon işonilmaydi.
   * lines: [{ id, v, qty }]   opts: { promo, delivery: 'courier' | 'pickup' }
   */
  function computeTotals(lines, opts) {
    opts = opts || {};
    var items = [], subtotal = 0;
    (lines || []).forEach(function (l) {
      var p = byId(l.id); if (!p) return;
      var v = variantOf(p, l.v);
      var qty = Math.max(1, Math.min(99, parseInt(l.qty, 10) || 1));
      var sum = v.price * qty;
      subtotal += sum;
      items.push({ id: p.id, v: v.index, size: v.size, qty: qty, price: v.price, sum: sum });
    });
    var code = (opts.promo || '').trim().toUpperCase();
    var promo = settings.promos[code];
    var discount = 0, promoError = null;
    if (code && !promo) promoError = 'invalid';
    else if (promo && promo.min && subtotal < promo.min) { promoError = 'min'; promo = null; }
    if (promo) discount = promo.percent ? Math.round(subtotal * promo.percent / 100) : Math.min(promo.amount, subtotal);
    var after = subtotal - discount;
    var delivery = 0;
    if (items.length && opts.delivery !== 'pickup' && after < settings.freeDeliveryFrom) delivery = settings.deliveryFee;
    return {
      items: items, count: items.reduce(function (n, i) { return n + i.qty; }, 0),
      subtotal: subtotal, discount: discount, promo: promo ? code : null, promoError: promoError,
      delivery: delivery, total: after + delivery,
      toFree: Math.max(0, settings.freeDeliveryFrom - after)
    };
  }

  return { settings: settings, products: products, categories: categories, byId: byId, variantOf: variantOf, computeTotals: computeTotals };
});
