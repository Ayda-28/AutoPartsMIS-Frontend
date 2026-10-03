/* ============================================================================
   صفحه اصلی — جستجوی خودرو، دسته‌بندی، پیشنهاد ویژه، تازه‌ترین‌ها
   ============================================================================ */
   (function () {
    'use strict';

    const U    = window.IkriUtil;
    const Api  = window.IkriApi;
    const Cart = window.IkriCart;
    const cfg  = window.SITE_CONFIG;

    if (!U || !Api || !cfg || !Cart) {
        console.error('[home.js] prerequisites missing', { U: !!U, Api: !!Api, cfg: !!cfg, Cart: !!Cart });
        return;
    }

    /* ============================================================
       جستجوی خودرو
       ============================================================ */
    function initCarSearch() {
        const input = document.getElementById('carSearchInput');
        const box   = document.getElementById('carSuggestions');
        if (!input || !box) return;

        const all = cfg.carModels || [];

        function render(list) {
            if (!list.length) { box.hidden = true; box.innerHTML = ''; return; }
            box.innerHTML = list.slice(0, 8).map(name =>
                `<button type="button" class="home-car-suggestion" data-name="${U.escapeHtml(name)}">
                    ${U.escapeHtml(name)}
                 </button>`
            ).join('');
            box.hidden = false;
        }

        input.addEventListener('input', () => {
            const q = input.value.trim();
            if (!q) { box.hidden = true; return; }
            render(all.filter(c => c.includes(q)));
        });

        input.addEventListener('focus', () => {
            if (!input.value.trim()) render(cfg.popularCars || all);
        });

        box.addEventListener('click', e => {
            const btn = e.target.closest('.home-car-suggestion');
            if (!btn) return;
            input.value = btn.dataset.name;
            box.hidden = true;
            window.location.href = 'products.html?car=' + encodeURIComponent(btn.dataset.name);
        });

        document.addEventListener('click', e => {
            if (!input.contains(e.target) && !box.contains(e.target)) box.hidden = true;
        });
    }

        /* ============================================================
       دسته‌بندی‌ها — با عکس
       ============================================================ */
       function initCategories() {
        const grid = document.getElementById('categoriesGrid');
        if (!grid) return;

        grid.innerHTML = (cfg.categories || []).map(c => {
            const iconHTML = c.image
                ? `<img class="home-category-img"
                        src="${U.escapeHtml(c.image)}"
                        alt="${U.escapeHtml(c.name)}"
                        loading="lazy" />`
                : `<span class="home-category-icon" aria-hidden="true">${U.escapeHtml(c.icon || '📦')}</span>`;

            return `<a class="home-category" href="products.html?category=${encodeURIComponent(c.name)}">
                        ${iconHTML}
                        <span class="home-category-name">${U.escapeHtml(c.name)}</span>
                    </a>`;
        }).join('');
    }

    /* ============================================================
       Trust points
       ============================================================ */
    function initTrustPoints() {
        const grid = document.getElementById('trustGrid');
        if (!grid) return;

        const points = (cfg.about && cfg.about.trustPoints) || [];
        grid.innerHTML = points.map(p =>
            `<div class="home-trust-card">
                <span class="home-trust-icon" aria-hidden="true">${U.escapeHtml(p.icon)}</span>
                <div class="home-trust-title">${U.escapeHtml(p.title)}</div>
                <div class="home-trust-text">${U.escapeHtml(p.text)}</div>
             </div>`
        ).join('');
    }

    /* ============================================================
       اطلاعات تماس و داستان
       ============================================================ */
    function initContactInfo() {
        const c = cfg.contact || {};
        const a = cfg.about || {};

        document.querySelectorAll('[data-contact="address"]').forEach(el => {
            el.textContent = c.address || '';
        });
        document.querySelectorAll('[data-contact="phone"]').forEach(el => {
            el.textContent = c.phone || '';
        });
        document.querySelectorAll('[data-contact="workingHours"]').forEach(el => {
            el.textContent = c.workingHours || '';
        });

        document.querySelectorAll('[data-contact-link="phone"]').forEach(el => {
            el.setAttribute('href', 'tel:' + (c.phoneLink || ''));
        });

        const storyEl = document.querySelector('[data-about="story"]');
        if (storyEl) storyEl.textContent = a.storyLine || '';
    }

    /* ============================================================
       دکمه سبد خرید (مثل صفحه محصولات)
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

    function updateCardActions(productId) {
        document
            .querySelectorAll(`.home-product-actions[data-product-id="${productId}"]`)
            .forEach(box => {
                box.innerHTML = getActionHTML(productId);
            });
    }

    /* ============================================================
       کارت محصول
       ============================================================ */
    function productCardHTML(p) {
        const url = Api.productUrl(p);

        const img = (p.images && p.images[0])
            ? `<img src="${U.escapeHtml(p.images[0])}" alt="${U.escapeHtml(p.name)}" loading="lazy" />`
            : `<span class="home-product-emoji" aria-hidden="true">${U.escapeHtml(p.emoji || '🔧')}</span>`;

        // ---------- قیمت با تخفیف (بدون بج درصد) ----------
        let priceHTML;

        if (p.originalPrice && p.originalPrice > p.price) {
            priceHTML = `
                <div class="home-product-price-box">
                    <span class="price-old">${U.formatPrice(p.originalPrice)}</span>
                    <span class="price-new">${U.formatPrice(p.price)}</span>
                </div>`;
        } else {
            priceHTML = `<span class="home-product-price">${U.formatPrice(p.price)}</span>`;
        }

        return `
            <article class="home-product-card">
                <a class="home-product-card-link" href="${U.escapeHtml(url)}" aria-label="${U.escapeHtml(p.name)}"></a>

                <div class="home-product-image">
                    ${img}
                </div>

                <div class="home-product-info">
                    <h3 class="home-product-name">${U.escapeHtml(p.name)}</h3>
                    <span class="home-product-cat">${U.escapeHtml(p.category || '')}</span>
                    ${priceHTML}

                    <div class="home-product-actions" data-product-id="${p.id}">
                        ${getActionHTML(p.id)}
                    </div>
                </div>
            </article>`;
    }

    /* ============================================================
       Featured + Newest
       ============================================================ */
    async function initFeaturedAndNewest() {
        const featuredGrid = document.getElementById('featuredGrid');
        const newestGrid   = document.getElementById('newestGrid');

        if (!featuredGrid && !newestGrid) return;

        try {
            const products = await Api.getProducts();

            // ---------- پیشنهاد ویژه: isFeatured = true، مرتب بر اساس تاریخ ----------
            if (featuredGrid) {
                const featured = products
                    .filter(p => p.isFeatured)
                    .slice()
                    .sort((a, b) => String(b.dateAdded || '').localeCompare(String(a.dateAdded || '')))
                    .slice(0, 4);

                featuredGrid.innerHTML = featured.length
                    ? featured.map(productCardHTML).join('')
                    : '<p class="home-empty-msg">به‌زودی محصولات ویژه اضافه می‌شوند.</p>';
            }

            // ---------- تازه‌ترین: ۸ محصول آخر بر اساس dateAdded ----------
            if (newestGrid) {
                const newest = products
                    .slice()
                    .sort((a, b) => String(b.dateAdded || '').localeCompare(String(a.dateAdded || '')))
                    .slice(0, 8);

                newestGrid.innerHTML = newest.length
                    ? newest.map(productCardHTML).join('')
                    : '<p class="home-empty-msg">هنوز محصولی اضافه نشده.</p>';
            }
        } catch (err) {
            console.warn('[home] products failed:', err);
            if (featuredGrid) featuredGrid.innerHTML = '<p class="home-empty-msg">خطا در بارگذاری.</p>';
            if (newestGrid)   newestGrid.innerHTML   = '<p class="home-empty-msg">خطا در بارگذاری.</p>';
        }
    }

    /* ============================================================
       کلیک روی دکمه‌های سبد در کارت‌ها
       ============================================================ */
    function initCartEvents() {
        const container = document.querySelector('.home-extras');
        if (!container) return;

        container.addEventListener('click', e => {
            const btn = e.target.closest('button[data-id]');
            if (!btn) return;

            const id = parseInt(btn.dataset.id, 10);
            if (!id) return;

            if (btn.classList.contains('add-to-cart'))      Cart.add(id);
            else if (btn.classList.contains('qty-plus'))    Cart.plus(id);
            else if (btn.classList.contains('qty-minus'))   Cart.minus(id);
            else if (btn.classList.contains('qty-trash'))   Cart.remove(id);
            else return;

            // جلوگیری از رفتن به صفحه محصول وقتی روی لینک overlay هست
            e.preventDefault();
            e.stopPropagation();

            // آپدیت UI همه کارت‌هایی که این محصول را دارند
            updateCardActions(id);
        });
    }

    /* ============================================================
       Init
       ============================================================ */
    function init() {
        initCarSearch();
        initCategories();
        initTrustPoints();
        initContactInfo();
        initCartEvents();
        initFeaturedAndNewest();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    /* اگر از صفحات دیگر برگشتی (bfcache) */
    window.addEventListener('pageshow', (e) => {
        if (e.persisted) {
            init();
        } else {
            // هنوز بعد از لود کامل، دکمه‌ها را همگام کن
            setTimeout(() => {
                document.querySelectorAll('.home-product-actions[data-product-id]').forEach(box => {
                    const id = parseInt(box.dataset.productId, 10);
                    if (id) box.innerHTML = getActionHTML(id);
                });
            }, 100);
        }
    });
})();