/*
 * ALYSIA — sayt sozlamalari.
 *
 * apiBase: '' bölsa sayt DEMO rejimida işlaydi — buyurtma faqat brauzerda saqlanadi.
 *          server/ papkasidagi Node.js serverni işga tuşirsangiz (node server/index.js),
 *          server bu faylni avtomatik ravişda apiBase: '/api' bilan almaştiradi.
 *          Boşqa domendagi backend uçun bu yerga töliq manzil yozing, masalan
 *          'https://api.alysia.uz/api'.
 *
 * Payme / Click kalitlari bu yerga YOZILMAYDI — ular faqat serverda (.env) turadi.
 * Tölov havolasini server yaratadi va brauzerga qaytaradi.
 */
window.ALYSIA_CONFIG = {
  apiBase: '',
  defaultLang: 'uz',          // 'uz' | 'en' | 'zh'
  phone: '+998 90 000 00 00', // ← özingizniki bilan almaştiring
  email: 'info@alysia.uz'     // ← özingizniki bilan almaştiring
};
