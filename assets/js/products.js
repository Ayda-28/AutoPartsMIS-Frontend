/* ============================================================================
   صفحه لیست محصولات — فیلتر، جستجو، سبد، URL Sync
   ============================================================================ */
   (function () {
    'use strict';

    const U    = window.IkriUtil;
    const Api  = window.IkriApi;
    const Cart = window.IkriCart;
    const cfg  = window.SITE_CONFIG;

    /* ---------- DOM ---------- */
    const grid = document.getElementById('productsGrid');
    if (!grid) return;

    const noResults      = document.getElementById('noResults');
    const resultsCount   = document.getElementById('resultsCount');
    const searchInput    = document.getElementById('searchInput');
    const carFilter      = document.getElementById('carFilter');
    const categoryFilter = document.getElementById('categoryFilter');
    const resetBtn       = document.getElementById('resetBtn');
    const listJsonLd     = document.getElementById('listJsonLd');

    let allProducts    = [];
    let searchDebounce = null;

    const state = { search: '', carType: '', category: '' };

    /* ============================================================
       URL Params — خواندن از آدرس
       ============================================================ */
    (function loadUrlParams() {
        const params = new URLSearchParams(window.location.search);
        state.carType  = params.get('car')      || '';
        state.category = params.get('category') || '';
        state.search   = params.get('q')        || '';
    })();

    function syncUrl() {
        const params = new URLSearchParams();
        if (state.search)   params.set('q', state.search);
        if (state.carType)  params.set('car', state.carType);
        if (state.category) params.set('category', state.category);
        const qs  = params.toString();
        const url = qs ? window.location.pathname + '?' + qs : window.location.pathname;
        history.replaceState({}, '', url);
    }

    /* ============================================================
       Matching
       ============================================================ */
    function productMatchesCategory(p, cat) {
        if (!cat) return true;
        return U.normalize(p.category || '') === U.normalize(cat);
    }

    function productMatchesCar(p, carQuery) {
        if (!carQuery) return true;

        const q     = U.normalize(carQuery);
        const types = (p.carType || []).map(t => U.normalize(t));

        // 1) تطابق دقیق: q = "پراید ۱۳۱", types شامل "پراید ۱۳۱"
        if (types.includes(q)) return true;

        // 2) تطابق کلی: q = "پراید" یا "پژو" یا "تیبا"
        //    "پراید ۱۳۱".startsWith("پراید ") → true
        if (types.some(t => t.startsWith(q + ' '))) return true;

        // 3) جستجو در متن carModels
        const models = U.normalize(p.carModels || '');
        if (models && models.includes(q)) return true;

        return false;
    }

    function productMatchesSearch(p, q) {
        if (!q) return true;
        return (
            U.normalize(p.name).includes(q) ||
            U.normalize(p.description).includes(q) ||
            U.normalize(p.fullDesc || '').includes(q) ||
            U.normalize(p.category || '').includes(q) ||
            U.normalize(p.carModels || '').includes(q) ||
            (p.carType || []).some(c => U.normalize(c).includes(q))
        );
    }

    /* ============================================================
       Actions — سبد خرید
       ============================================================ */
    function getActionHTML(productId) {
        const qty = Cart.getQty(productId);

        if (qty === 0) {
            return `<button type="button" class="add-to-cart" data-id="${productId}"
                            aria-label="افزودن به سبد خرید">افزودن به سبد</button>`;
        }

        return `
            <div class="qty-control" role="group" aria-label="کنترل تعداد در سبد">
                <button type="button" class="qty-btn qty-plus"  data-id="${productId}" aria-label="افزایش تعداد">+</button>
                <span class="qty-count" aria-live="polite">${U.toFa(qty)}</span>
                <button type="button" class="qty-btn qty-minus" data-id="${productId}" aria-label="کاهش تعداد">−</button>
                <button type="button" class="qty-btn qty-trash" data-id="${productId}" aria-label="حذف از سبد">🗑</button>
            </div>`;
    }

    /* ============================================================
       Card
       ============================================================ */
       function cardHTML(p) {
        const url   = Api.productUrl(p);
        const badge = (p.carType && p.carType.length)
            ? U.escapeHtml(p.carType.join(' / '))
            : '';

        const imgHTML = (p.images && p.images.length > 0)
            ? `<img src="${U.escapeHtml(p.images[0])}" alt="${U.escapeHtml(p.name)}" loading="lazy" />`
            : `<span class="product-emoji" aria-hidden="true">${U.escapeHtml(p.emoji || '🔧')}</span>`;

        // ---------- قیمت با تخفیف (بدون بج درصد) ----------
        let priceHTML;

        if (p.originalPrice && p.originalPrice > p.price) {
            priceHTML = `
                <div class="product-price-box">
                    <span class="price-old">${U.formatPrice(p.originalPrice)}</span>
                    <span class="price-new">${U.formatPrice(p.price)}</span>
                </div>`;
        } else {
            priceHTML = `<span class="product-price">${U.formatPrice(p.price)}</span>`;
        }

        return `
            <article class="product-card">
                <a class="product-card-link" href="${U.escapeHtml(url)}"
                aria-label="مشاهده جزئیات ${U.escapeHtml(p.name)}"></a>
                <div class="product-image">
                    ${imgHTML}
                    ${badge ? `<span class="product-badge">${badge}</span>` : ''}
                </div>
                <div class="product-info">
                    <h3 class="product-name">${U.escapeHtml(p.name)}</h3>
                    ${p.description ? `<p class="product-desc">${U.escapeHtml(p.description)}</p>` : ''}
                    <span class="product-category">${U.escapeHtml(p.category || '')}</span>
                    <div class="product-footer">
                        ${priceHTML}
                        <div class="product-actions" data-product-id="${p.id}">
                            ${getActionHTML(p.id)}
                        </div>
                    </div>
                </div>
            </article>`;
    }

    /* ============================================================
       Render
       ============================================================ */
    function renderProducts() {
        const q = U.normalize(state.search);

        const filtered = allProducts.filter(p =>
            productMatchesSearch(p, q) &&
            productMatchesCategory(p, state.category) &&
            productMatchesCar(p, state.carType)
        );

        if (resultsCount) {
            resultsCount.textContent = filtered.length === 0
                ? 'هیچ محصولی مطابق فیلترها پیدا نشد'
                : `${U.toFa(filtered.length)} محصول یافت شد`;
        }

        if (filtered.length === 0) {
            grid.innerHTML = '';
            if (noResults) noResults.hidden = false;
            updateListJsonLd([]);
            return;
        }

        if (noResults) noResults.hidden = true;
        grid.innerHTML = filtered.map(cardHTML).join('');
        updateListJsonLd(filtered);
    }

    /* ---------- JSON-LD ItemList ---------- */
    function updateListJsonLd(items) {
        if (!listJsonLd) return;
        const data = {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            itemListElement: items.slice(0, 50).map((p, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                url: Api.productCanonical(p),
                name: p.name
            }))
        };
        listJsonLd.textContent = JSON.stringify(data);
    }

    /* ---------- Update one card's actions ---------- */
    function updateCardActions(productId) {
        const container = grid.querySelector(`.product-actions[data-product-id="${productId}"]`);
        if (container) container.innerHTML = getActionHTML(productId);
    }

    /* ============================================================
       Events
       ============================================================ */
    function handleCartClick(btn) {
        const id = parseInt(btn.dataset.id, 10);
        if (!id) return false;

        if (btn.classList.contains('add-to-cart'))      Cart.add(id);
        else if (btn.classList.contains('qty-plus'))    Cart.plus(id);
        else if (btn.classList.contains('qty-minus'))   Cart.minus(id);
        else if (btn.classList.contains('qty-trash'))   Cart.remove(id);
        else return false;

        updateCardActions(id);
        return true;
    }

    function initEvents() {
        if (searchInput) {
            searchInput.addEventListener('input', e => {
                clearTimeout(searchDebounce);
                searchDebounce = setTimeout(() => {
                    state.search = e.target.value.trim();
                    syncUrl();
                    renderProducts();
                }, 200);
            });
        }

        if (carFilter) {
            carFilter.addEventListener('change', e => {
                state.carType = e.target.value;
                syncUrl();
                renderProducts();
            });
        }

        if (categoryFilter) {
            categoryFilter.addEventListener('change', e => {
                state.category = e.target.value;
                syncUrl();
                renderProducts();
            });
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                state.search = '';
                state.carType = '';
                state.category = '';

                if (searchInput)    searchInput.value = '';
                if (carFilter)      carFilter.value = '';
                if (categoryFilter) categoryFilter.value = '';

                history.replaceState({}, '', window.location.pathname);
                renderProducts();
            });
        }

        grid.addEventListener('click', e => {
            const btn = e.target.closest('button');
            if (btn && btn.dataset.id) {
                if (handleCartClick(btn)) {
                    e.preventDefault();
                    e.stopPropagation();
                }
            }
        });
    }

    /* ============================================================
       Filters — پر کردن dropdown ها
       ============================================================ */
    function ensureOption(selectEl, value) {
        if (!selectEl || !value) return;
        const exists = Array.from(selectEl.options).some(o => o.value === value);
        if (!exists) {
            const opt = document.createElement('option');
            opt.value = value;
            opt.textContent = value;
            selectEl.appendChild(opt);
        }
    }

    async function initFilters() {
        // ---------- Categories ----------
        if (categoryFilter) {
            let cats = (cfg.categories || []).slice();
            if (!cats.length) {
                try { cats = await Api.getCategories(); } catch (e) {}
            }
            cats.forEach(c => {
                const name = typeof c === 'string' ? c : c.name;
                if (!name) return;
                const opt = document.createElement('option');
                opt.value = name;
                opt.textContent = name;
                categoryFilter.appendChild(opt);
            });
        }

        // ---------- Cars ----------
        if (carFilter) {
            let cars = (cfg.carModels || []).slice();
            if (!cars.length) {
                try { cars = await Api.getCars(); } catch (e) {}
            }
            cars.forEach(c => {
                const name = typeof c === 'string' ? c : c.name;
                if (!name) return;
                const opt = document.createElement('option');
                opt.value = name;
                opt.textContent = name;
                carFilter.appendChild(opt);
            });
        }

        // اگر URL پارامتر داشت که در dropdown نیست، اضافه‌اش کن
        ensureOption(categoryFilter, state.category);
        ensureOption(carFilter, state.carType);

        // مقادیر جاری را انتخاب کن
        if (searchInput)    searchInput.value    = state.search;
        if (categoryFilter) categoryFilter.value = state.category;
        if (carFilter)      carFilter.value      = state.carType;
    }

    /* ============================================================
       Init
       ============================================================ */
    async function init() {
        await initFilters();

        try {
            allProducts = await Api.getProducts();
        } catch (err) {
            console.error('[products] load failed:', err);
            if (resultsCount) resultsCount.textContent = 'خطا در بارگذاری محصولات';
            return;
        }

        renderProducts();
    }

    initEvents();
    init();
})();