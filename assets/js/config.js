/* ============================================================================
   تنظیمات سراسری سایت
   ============================================================================ */
   window.SITE_CONFIG = {

    /* ---------- اطلاعات فروشگاه ---------- */
    siteName: 'فروشگاه لوازم یدکی اکبری',
    siteNameShort: 'اکبری',
    siteTagline: 'کیفیت، اصالت، اطمینان',
    description: 'خرید آنلاین لوازم یدکی اصلی پراید، پژو و تیبا با ضمانت اصالت و گارانتی.',
    currency: 'IRR',
    priceRange: '$$',

    /* ---------- اطلاعات تماس ---------- */
    contact: {
        phone:        '031-00000000',
        phoneLink:    '+982100000000',
        mobile:       '۰۹۱۲-۰۰۰۰۰۰۰',
        mobileLink:   '+989120000000',
        email:        'info@example.com',
        address:      'اصفهان-شاهین‌شهر خیابان سعدی شمالی (صنعتی) پلاک',
        addressShort: 'شاهین‌شهر',
        workingHours: 'شنبه تا پنج‌شنبه — ۹ صبح تا ۸ شب',
        mapUrl:       ''
    },

    /* ---------- داستان فروشگاه ---------- */
    about: {
        yearsExperience: '۲۰',
        storyLine: 'بیش از ۲۰ سال تجربه در زمینه‌ی لوازم یدکی خودروهای ایرانی و خارجی',
        trustPoints: [
            { icon: '✓',  title: 'اصالت کالا',     text: 'تضمین اورجینال بودن تمام قطعات' },
            { icon: '↩',  title: 'بازگشت وجه',     text: 'تا ۷ روز پس از خرید' },
            { icon: '🚚', title: 'ارسال سریع',     text: 'ارسال به تمام نقاط کشور' },
            { icon: '📞', title: 'پشتیبانی تلفنی', text: 'پاسخگویی در ساعات کاری' }
        ]
    },

    /* ---------- دسته‌بندی‌ها ---------- */
    categories: [
        { slug: 'oil-filter', name: 'روغن، فیلتر و مصرفی‌ها', image: '/assets/imgs/oil.png' },
        { slug: 'brake',      name: 'لنت و دیسک ترمز',        image: '/assets/imgs/lent.png' },
        { slug: 'suspension', name: 'کمک‌فنر و فنر',          image: '/assets/imgs/fanar.png' },
        { slug: 'electrical', name: 'برق خودرو',              image: '/assets/imgs/bargh.png' },
        { slug: 'belt',       name: 'تسمه و واترپمپ',         image: '/assets/imgs/tsme.png' },
        { slug: 'clutch',     name: 'کلاچ و گیربکس',          image: '/assets/imgs/klch.png' },
        { slug: 'cooling',    name: 'کولر و بخاری',           image: '/assets/imgs/kooler.png' },
        { slug: 'exhaust',    name: 'اگزوز',                  image: '/assets/imgs/egzoz.png' },
        { slug: 'engine',     name: 'موتور و تجهیزات جانبی',    image: '/assets/imgs/motor.png' },
        { slug: 'other',      name: 'متفرقه',                 image: '/assets/imgs/ext.png' }
    ],

    /* ---------- مدل‌های خودرو ---------- */
    carModels: [
        'پراید ۱۱۱', 'پراید ۱۳۱', 'پراید ۱۳۲', 'پراید صندوق‌دار',
        'تیبا', 'تیبا ۲', 'ساینا', 'کوییک', 'شاهین', 'شاهین CVT',
        'پژو ۲۰۶', 'پژو ۲۰۷', 'پژو پارس', 'پژو ۴۰۵',
        'سمند', 'دنا', 'دنا پلاس', 'رانا', 'آریسان',
        'هایما S7', 'چری تیگو ۵', 'چری تیگو ۷', 'کیا سراتو'
    ],
    popularCars: ['پراید ۱۳۱', 'تیبا', 'شاهین', 'پژو ۲۰۶'],

    /* ---------- دامنه و API ---------- */
    baseUrl: 'http://127.0.0.1:5500',
    apiBase: 'http://localhost:8080/api',
    useMockData: false,          
    apiTimeout: 10000,

    /* ---------- مسیرهای API ---------- */
    endpoints: {
        publicProducts:      '/public/products',
        publicProductById:   '/public/products/{id}',
        publicProductBySlug: '/public/products/slug/{slug}',
        publicCategories:    '/public/categories',
        publicVehicleTypes:  '/public/vehicle-types',
        publicOrderCreate:   '/public/orders/create',
        publicOrderTrack:    '/public/orders/track'
    },

    /* ---------- تنظیمات تخفیف ---------- */
    discount: {
        showBadgeIfPercentGte: 5,    // اگر تخفیف >= ۵٪ بود، بج نمایش بده
        badgeText: 'تخفیف ویژه'
    },

    /* ---------- تصاویر ---------- */
    ogImage: '/assets/imgs/og-cover.jpg',
    logo:    '/assets/imgs/file_00000000898c81f48c44cb7d01e07cbd.png'
};