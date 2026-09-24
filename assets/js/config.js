/* ============================================================================
   تنظیمات سراسری سایت
   ============================================================================ */
   window.SITE_CONFIG = {

    /* ---------- اطلاعات فروشگاه (برای SEO و JSON-LD) ---------- */
    siteName: 'فروشگاه لوازم یدکی اکبری',
    siteNameShort: 'اکبری',
    siteTagline: 'کیفیت، اصالت، اطمینان',
    description: 'خرید آنلاین لوازم یدکی اصلی پراید، پژو و تیبا با ضمانت اصالت و گارانتی.',
    phone: '+98-21-00000000',
    addressLocality: 'تهران',
    addressCountry: 'IR',
    currency: 'IRR',
    priceRange: '$$',

    /* ---------- دامنه و API ---------- */
    baseUrl: 'http://127.0.0.1:5500',           // آدرس فرانت (برای canonical/og:url)
    apiBase: 'http://localhost:8080/api',       // آدرس بک‌اند (برای fetch)
    useMockData: true,
    apiTimeout: 10000,                          // میلی‌ثانیه

    /* ---------- مسیرهای API ---------- */
    endpoints: {
        publicProducts:    '/public/products',
        publicProductById: '/public/products/{id}'
    },

    /* ---------- تصاویر پیش‌فرض ---------- */
    ogImage: '/assets/imgs/og-cover.jpg',
    logo: '/assets/imgs/file_00000000898c81f48c44cb7d01e07cbd.png'
};