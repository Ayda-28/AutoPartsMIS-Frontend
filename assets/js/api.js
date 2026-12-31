/* ============================================================================
   لایه داده — تمام تماس‌ها با بک‌اند از اینجا انجام می‌شود
   ============================================================================ */
window.IkriApi = (function () {
    'use strict';

    const cfg  = window.SITE_CONFIG;
    const mock = window.IKRI_MOCK_DATA || { products: [], categories: [], cars: [] };

    /* ---------- Cache ---------- */
    let _productsCache   = null;
    let _categoriesCache = null;
    let _carsCache       = null;

    /* ============================================================
       Normalize — تبدیل Product از شکل Backend به شکل UI
       ============================================================ */
    function normalizeProduct(p) {
        if (!p) return null;

        // قیمت مؤثر: اگه تخفیف معتبر بود از تخفیف، وگرنه از قیمت اصلی
        const rawPrice = Number(p.price) || 0;
        const discount = p.siteDiscountPrice != null ? Number(p.siteDiscountPrice) : null;
        const hasDiscount = discount != null && discount > 0 && discount < rawPrice;

        // تصاویر: هر دو فیلد Backend (imageUrl + imageUrl2)
        const images = [p.imageUrl, p.imageUrl2].filter(Boolean);

        return {
            id: p.id,
            name: p.name || '',
            description: p.description || '',

            // قیمت مؤثر + قیمت اصلی برای نمایش خط‌خورده
            price: hasDiscount ? discount : rawPrice,
            originalPrice: hasDiscount ? rawPrice : null,

            stockQuantity: p.stockQuantity ?? 0,

            category:   p.categoryName || '',
            categoryId: p.categoryId ?? null,

            imageUrl: images[0] || null,
            images:   images,

            // فیلدهایی که Backend فعلاً ندارد یا با نام دیگه میاد
            slug: null,
            sku: null,
            mpn: null,
            fullDesc: p.description || '',
            carType: Array.isArray(p.vehicleTypeNames) ? p.vehicleTypeNames : [],
            carModels: '',
            specs: {},
            emoji: '🔧',

            // اضافه‌شده با بک‌اند جدید
            isFeatured: p.isFeatured ?? false,
            dateAdded:  p.createdAt || p.dateAdded || null
        };
    }

    /* ---------- URL Builder (برای path params) ---------- */
    function buildUrl(tpl, params) {
        let url = cfg.apiBase + tpl;
        Object.keys(params || {}).forEach(k => {
            url = url.replace('{' + k + '}', encodeURIComponent(params[k]));
        });
        return url;
    }

    /* ---------- ساخت Query String (برای فیلترها) ---------- */
    function buildQuery(params) {
        const usp = new URLSearchParams();
        Object.keys(params || {}).forEach(k => {
            const v = params[k];
            if (v === undefined || v === null || v === '') return;
            usp.set(k, v);
        });
        const qs = usp.toString();
        return qs ? ('?' + qs) : '';
    }

    /* ---------- Fetch با Timeout ---------- */
    async function request(url, options = {}) {
        const ctrl  = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), cfg.apiTimeout || 10000);

        try {
            const res = await fetch(url, {
                ...options,
                headers: {
                    'Accept': 'application/json',
                    ...(options.headers || {})
                },
                signal: ctrl.signal
            });
            if (!res.ok) throw new Error('HTTP ' + res.status + ' — ' + url);
            return await res.json();
        } catch (err) {
            if (err.name === 'AbortError') {
                throw new Error('Timeout — ' + url);
            }
            throw err;
        } finally {
            clearTimeout(timer);
        }
    }

    /* ============================================================
       محصولات
       بدون گزینه → همه‌ی محصولات (size=200) با کش
       با گزینه → فیلتر سمت سرور (categoryId, vehicleTypeId, featured, q, page, size)
       ============================================================ */
    async function getProducts(options) {
        const opts = options || {};
        const hasAnyOption = Object.keys(opts).some(k => {
            const v = opts[k];
            return v !== undefined && v !== null && v !== '';
        });

        if (!hasAnyOption && _productsCache) return _productsCache;

        // --- mock ---
        if (cfg.useMockData) {
            const list = (mock.products || []).slice();
            if (!hasAnyOption) _productsCache = list;
            return list;
        }

        // --- real backend ---
        const query = {
            categoryId:    opts.categoryId,
            vehicleTypeId: opts.vehicleTypeId,
            featured:      opts.featured,
            q:             opts.q,
            page:          opts.page,
            size:          opts.size ?? 200    // راه‌حل موقت: ۲۰۰ تا کل محصولات
        };

        const url = buildUrl(cfg.endpoints.publicProducts) + buildQuery(query);
        const response = await request(url);
        const list = response?.content ?? [];
        const normalized = list.map(normalizeProduct);

        if (!hasAnyOption) _productsCache = normalized;
        return normalized;
    }

    async function getProductById(id) {
        if (!id) return null;

        if (cfg.useMockData) {
            return (mock.products || []).find(p => String(p.id) === String(id)) || null;
        }

        try {
            const raw = await request(buildUrl(cfg.endpoints.publicProductById, { id }));
            return normalizeProduct(raw);
        } catch (e) {
            console.warn('[API] getProductById failed:', e);
            return null;
        }
    }

    /* ============================================================
       محصول با slug (Backend فعلاً ندارد، فقط mock)
       ============================================================ */
    async function getProductBySlug(slug) {
        if (!slug) return null;

        if (cfg.useMockData) {
            return (mock.products || []).find(p => p.slug === slug) || null;
        }

        if (!cfg.endpoints.publicProductBySlug) return null;

        try {
            const raw = await request(buildUrl(cfg.endpoints.publicProductBySlug, { slug }));
            return normalizeProduct(raw);
        } catch (e) {
            console.warn('[API] getProductBySlug failed:', e);
            return null;
        }
    }

    /* ============================================================
       دسته‌بندی‌ها — نام‌ها از config.js (برای نمایش با تصویر)
       ============================================================ */
    async function getCategories(force = false) {
        if (_categoriesCache && !force) return _categoriesCache;

        if (cfg.categories && cfg.categories.length) {
            _categoriesCache = cfg.categories.map(c =>
                typeof c === 'string' ? c : c.name
            );
            return _categoriesCache;
        }

        if (cfg.useMockData) {
            _categoriesCache = (mock.categories || []).slice();
            return _categoriesCache;
        }

        try {
            const products = await getProducts();
            const set = new Set();
            products.forEach(p => { if (p.category) set.add(p.category); });
            _categoriesCache = Array.from(set);
        } catch (e) {
            _categoriesCache = [];
        }
        return _categoriesCache;
    }

    /* ============================================================
       دسته‌بندی‌ها از API (شامل id) — برای فیلتر سمت سرور در آینده
       ============================================================ */
    async function getCategoriesFromApi() {
        if (cfg.useMockData) return [];
        try {
            const raw = await request(buildUrl(cfg.endpoints.publicCategories));
            return Array.isArray(raw) ? raw : [];
        } catch (e) {
            console.warn('[API] getCategoriesFromApi failed:', e);
            return [];
        }
    }

    /* ============================================================
       مدل‌های خودرو — نام‌ها از config.js
       ============================================================ */
    async function getCars(force = false) {
        if (_carsCache && !force) return _carsCache;

        if (cfg.carModels && cfg.carModels.length) {
            _carsCache = cfg.carModels.slice();
            return _carsCache;
        }

        if (cfg.useMockData) {
            _carsCache = (mock.cars || []).slice();
            return _carsCache;
        }

        _carsCache = [];
        return _carsCache;
    }

    /* ============================================================
       مدل‌های خودرو از API (شامل id) — برای فیلتر سمت سرور در آینده
       ============================================================ */
    async function getVehicleTypesFromApi() {
        if (cfg.useMockData) return [];
        try {
            const raw = await request(buildUrl(cfg.endpoints.publicVehicleTypes));
            return Array.isArray(raw) ? raw : [];
        } catch (e) {
            console.warn('[API] getVehicleTypesFromApi failed:', e);
            return [];
        }
    }

    /* ============================================================
       URL صفحه محصول
       ============================================================ */
    function productUrl(product) {
        if (!product) return 'products.html';
        if (product.slug) {
            return 'product.html?slug=' + encodeURIComponent(product.slug);
        }
        return 'product.html?id=' + encodeURIComponent(product.id);
    }

    function productCanonical(product) {
        if (!product) return cfg.baseUrl + '/products.html';
        return cfg.baseUrl + '/' + productUrl(product);
    }

    /* ============================================================
       Export
       ============================================================ */
    return {
        getProducts,
        getProductById,
        getProductBySlug,
        getCategories,
        getCategoriesFromApi,
        getCars,
        getVehicleTypesFromApi,
        productUrl,
        productCanonical
    };
})();