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
       Backend: {id, name, description, price, stockQuantity,
                 imageUrl, categoryId, categoryName}
       UI:      {id, name, description, price, stockQuantity,
                 category, categoryId, images[], ...}
       ============================================================ */
    function normalizeProduct(p) {
        if (!p) return null;
        return {
            id: p.id,
            name: p.name || '',
            description: p.description || '',
            price: Number(p.price) || 0,
            stockQuantity: p.stockQuantity ?? 0,

            category:   p.categoryName || '',
            categoryId: p.categoryId ?? null,

            imageUrl: p.imageUrl || null,
            images:   p.imageUrl ? [p.imageUrl] : [],

            // فیلدهایی که Backend فعلاً ندارد — با مقدار خالی پر می‌کنیم
            // تا products.js / product.js / cart-page.js کرش نکند
            slug: null,
            sku: null,
            mpn: null,
            fullDesc: p.description || '',
            carType: [],
            carModels: '',
            specs: {},
            emoji: '🔧'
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

        // Backend یک Page برمی‌گرداند: {content: [...], ...}
        const list = response?.content ?? [];

        _productsCache = list.map(normalizeProduct);
        return _productsCache;
    }

    async function getProductById(id) {
        if (cfg.useMockData) {
            return (mock.products || []).find(p => String(p.id) === String(id)) || null;
        }
        const raw = await request(buildUrl(cfg.endpoints.publicProductById, { id }));
        return normalizeProduct(raw);
    }

    /* ============================================================
       دسته‌بندی و خودرو
       Backend فعلاً endpoint عمومی برای این‌ها ندارد.
       راه‌حل: از لیست محصولات استخراج می‌کنیم.
       ============================================================ */
    async function getCategories(force = false) {
        if (_categoriesCache && !force) return _categoriesCache;

        if (cfg.useMockData) {
            _categoriesCache = (mock.categories || []).slice();
            return _categoriesCache;
        }

        // از محصولات استخراج کن — چون Backend public categories ندارد
        try {
            const products = await getProducts();
            const map = new Map();
            products.forEach(p => {
                if (p.categoryId != null && !map.has(p.categoryId)) {
                    map.set(p.categoryId, {
                        id: p.categoryId,
                        name: p.category || 'دسته‌بندی ' + p.categoryId
                    });
                }
            });
            _categoriesCache = Array.from(map.values());
        } catch (e) {
            console.warn('[API] getCategories fallback failed:', e);
            _categoriesCache = [];
        }
        return _categoriesCache;
    }

    async function getCars(force = false) {
        if (_carsCache && !force) return _carsCache;

        if (cfg.useMockData) {
            _carsCache = (mock.cars || []).slice();
            return _carsCache;
        }

        // Backend endpoint cars ندارد → آرایه خالی
        _carsCache = [];
        return _carsCache;
    }

    /* ============================================================
    URL صفحه محصول
    Backend فعلاً slug ندارد → با id کار می‌کنیم
       ============================================================ */
    function productUrl(product) {
        if (!product) return 'products.html';
        if (product.slug) {
            return 'product.html?slug=' + encodeURIComponent(product.slug);
        }
        return 'product.html?id=' + encodeURIComponent(product.id);
    }

    /* ---------- Canonical URL کامل ---------- */
    function productCanonical(product) {
        if (!product) return cfg.baseUrl + '/products.html';
        return cfg.baseUrl + '/' + productUrl(product);
    }

    return {
        getProducts,
        getProductById,
        getCategories,
        getCars,
        productUrl,
        productCanonical
    };
})();