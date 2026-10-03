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
        return {
            id: p.id,
            name: p.name || '',
            description: p.description || '',
            price: Number(p.price) || 0,
            originalPrice: p.originalPrice ? Number(p.originalPrice) : null,
            stockQuantity: p.stockQuantity ?? 0,

            category:   p.categoryName || '',
            categoryId: p.categoryId ?? null,

            imageUrl: p.imageUrl || null,
            images:   p.imageUrl ? [p.imageUrl] : [],

            // فیلدهایی که Backend فعلاً ندارد
            slug: null,
            sku: null,
            mpn: null,
            fullDesc: p.description || '',
            carType: [],
            carModels: '',
            specs: {},
            emoji: '🔧',

            isFeatured: p.isFeatured ?? false,
            dateAdded:  p.dateAdded  || null
        };
    }

    /* ---------- URL Builder ---------- */
    function buildUrl(tpl, params) {
        let url = cfg.apiBase + tpl;
        Object.keys(params || {}).forEach(k => {
            url = url.replace('{' + k + '}', encodeURIComponent(params[k]));
        });
        return url;
    }

    /* ---------- Fetch با Timeout ---------- */
    async function request(url) {
        const ctrl  = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), cfg.apiTimeout || 10000);

        try {
            const res = await fetch(url, {
                headers: { 'Accept': 'application/json' },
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
       ============================================================ */
    async function getProducts() {
        if (_productsCache) return _productsCache;

        if (cfg.useMockData) {
            _productsCache = (mock.products || []).slice();
            return _productsCache;
        }

        const response = await request(buildUrl(cfg.endpoints.publicProducts));
        const list = response?.content ?? [];
        _productsCache = list.map(normalizeProduct);
        return _productsCache;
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
       محصول با slug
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
       دسته‌بندی — منبع اصلی config.js
       ============================================================ */
    async function getCategories(force = false) {
        if (_categoriesCache && !force) return _categoriesCache;

        // منبع اصلی: config.js
        if (cfg.categories && cfg.categories.length) {
            _categoriesCache = cfg.categories.map(c =>
                typeof c === 'string' ? c : c.name
            );
            return _categoriesCache;
        }

        // Fallback: از mock
        if (cfg.useMockData) {
            _categoriesCache = (mock.categories || []).slice();
            return _categoriesCache;
        }

        // از محصولات استخراج کن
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
       خودروها — منبع اصلی config.js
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
        getCars,
        productUrl,
        productCanonical
    };
})();