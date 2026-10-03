/* ============================================================================
   صفحه جزئیات محصول
   ============================================================================ */
   (function () {
    'use strict';

    const U    = window.IkriUtil;
    const Api  = window.IkriApi;
    const Cart = window.IkriCart;
    const cfg  = window.SITE_CONFIG;

    const page = document.querySelector('[data-product-page]');
    if (!page) return;

    if (!U || !Api || !Cart || !cfg) {
        console.error('[product.js] prerequisites missing');
        return;
    }

    /* ---------- DOM ---------- */
    const el = {
        loading:      document.getElementById('productLoading'),
        content:      document.getElementById('productContent'),
        breadcrumb:   document.getElementById('breadcrumbName'),

        gallerySlide:   document.getElementById('gallerySlide'),
        galleryThumbs:  document.getElementById('galleryThumbs'),
        galleryCounter: document.getElementById('galleryCounter'),
        galleryPrev:    document.getElementById('galleryPrev'),
        galleryNext:    document.getElementById('galleryNext'),

        category:     document.getElementById('productCategory'),
        title:        document.getElementById('productTitle'),
        shortdesc:    document.getElementById('productShortDesc'),
        cars:         document.getElementById('productCars'),
        carsModels:   document.getElementById('productCarsModels'),
        price:        document.getElementById('productPrice'),
        actions:      document.getElementById('productActions'),
        meta:         document.getElementById('productMeta'),

        desc:           document.getElementById('productDesc'),
        specs:          document.getElementById('productSpecs'),
        specsSection:   document.getElementById('productSpecsSection'),

        related:        document.getElementById('relatedGrid'),
        relatedSection: document.getElementById('relatedSection')
    };

    let product = null;
    let currentImg = 0;

    /* ============================================================
       Params
       ============================================================ */
    function getParams() {
        const p = new URLSearchParams(window.location.search);
        return {
            id:   p.get('id'),
            slug: p.get('slug')
        };
    }

    /* ============================================================
       Gallery
       ============================================================ */
    function getImages() {
        if (product && product.images && product.images.length) return product.images;
        return [null];   // fallback به ایموجی
    }

    function renderGallery() {
        const images = getImages();
        if (currentImg < 0) currentImg = images.length - 1;
        if (currentImg >= images.length) currentImg = 0;

        const src = images[currentImg];
        if (src) {
            el.gallerySlide.innerHTML =
                `<img src="${U.escapeHtml(src)}" alt="${U.escapeHtml(product.name)}" />`;
        } else {
            el.gallerySlide.innerHTML =
                `<span class="pd-emoji-slide" aria-hidden="true">${U.escapeHtml(product.emoji || '🔧')}</span>`;
        }

        el.galleryCounter.textContent = `${U.toFa(currentImg + 1)} از ${U.toFa(images.length)}`;

        const multi = images.length > 1;
        el.galleryPrev.style.display = multi ? '' : 'none';
        el.galleryNext.style.display = multi ? '' : 'none';

        el.galleryThumbs.querySelectorAll('.pd-thumb').forEach((th, i) => {
            th.classList.toggle('active', i === currentImg);
        });
    }

    function buildThumbs() {
        const images = getImages();

        el.galleryThumbs.innerHTML = images.map((src, i) => {
            const inner = src
                ? `<img src="${U.escapeHtml(src)}" alt="" loading="lazy" />`
                : `<span class="pd-emoji-slide">${U.escapeHtml(product.emoji || '🔧')}</span>`;

            return `<button type="button" class="pd-thumb${i === 0 ? ' active' : ''}"
                            data-index="${i}"
                            aria-label="تصویر ${i + 1}">${inner}</button>`;
        }).join('');

        el.galleryThumbs.querySelectorAll('.pd-thumb').forEach(th => {
            th.addEventListener('click', () => {
                const idx = parseInt(th.dataset.index, 10);
                if (isNaN(idx)) return;
                currentImg = idx;
                renderGallery();
            });
        });
    }

    /* ============================================================
       Actions — سبد خرید
       ============================================================ */
    function getActionHTML() {
        const qty = Cart.getQty(product.id);

        if (qty === 0) {
            return `<button type="button" class="pd-add-btn" data-id="${product.id}">
                        افزودن به سبد خرید
                    </button>`;
        }

        return `
            <div class="pd-qty-control" role="group" aria-label="کنترل تعداد">
                <button type="button" class="pd-qty-btn pd-qty-trash" data-id="${product.id}" aria-label="حذف">🗑</button>
                <button type="button" class="pd-qty-btn pd-qty-minus" data-id="${product.id}" aria-label="کاهش">−</button>
                <span class="pd-qty-count" aria-live="polite">${U.toFa(qty)}</span>
                <button type="button" class="pd-qty-btn pd-qty-plus" data-id="${product.id}" aria-label="افزایش">+</button>
            </div>`;
    }

    function updateActions() {
        el.actions.innerHTML = getActionHTML();
    }

    /* ============================================================
       Render
       ============================================================ */
    function renderProduct(p) {
        product = p;

        document.title = p.name + ' | فروشگاه لوازم یدکی اکبری';
        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc) metaDesc.setAttribute('content', (p.description || p.name) + ' | فروشگاه اکبری');

        if (el.breadcrumb) el.breadcrumb.textContent = p.name;

        // Category
        el.category.textContent = p.category || 'دسته‌بندی نشده';

        // Title
        el.title.textContent = p.name;

        // Short description
        if (el.shortdesc) {
            el.shortdesc.textContent = p.description || '';
        }

        // Cars chips
        const cars = p.carType || [];
        el.cars.innerHTML = cars.length
            ? cars.map(c => `<span class="pd-car-chip">${U.escapeHtml(c)}</span>`).join('')
            : '<span class="pd-car-chip" style="opacity:.5">نامشخص</span>';

        // Car models
        if (el.carsModels) {
            el.carsModels.textContent = p.carModels
                ? `تیپ‌های سازگار: ${p.carModels}`
                : '';
        }

        // Price
        if (p.originalPrice && p.originalPrice > p.price) {
            const percent = Math.round((1 - p.price / p.originalPrice) * 100);
            el.price.innerHTML = `
                <span class="pd-price-old">${U.formatPrice(p.originalPrice)}</span>
                <span class="pd-price-new">
                    ${U.formatPrice(p.price)}
                    <span class="pd-discount-percent">${U.toFa(percent)}٪ تخفیف</span>
                </span>`;
        } else {
            el.price.innerHTML = U.formatPrice(p.price);
        }

        // Meta (SKU/MPN)
        const metaParts = [];
        if (p.sku) metaParts.push(`<span>کد کالا: <strong>${U.escapeHtml(p.sku)}</strong></span>`);
        if (p.mpn) metaParts.push(`<span>شماره فنی: <strong>${U.escapeHtml(p.mpn)}</strong></span>`);
        el.meta.innerHTML = metaParts.join('');

        // Description
        const fullText = p.fullDesc || p.description || 'توضیحی برای این محصول ثبت نشده است.';
        el.desc.textContent = fullText;

        // Specs table
        if (p.specs && Object.keys(p.specs).length > 0) {
            el.specs.innerHTML = Object.entries(p.specs).map(([k, v]) =>
                `<tr><th scope="row">${U.escapeHtml(k)}</th><td>${U.escapeHtml(v)}</td></tr>`
            ).join('');
            el.specsSection.hidden = false;
        } else {
            el.specsSection.hidden = true;
        }

        // Gallery
        currentImg = 0;
        buildThumbs();
        renderGallery();

        // Actions
        updateActions();
    }

    /* ============================================================
       Related products
       ============================================================ */
    async function renderRelated() {
        if (!el.related || !product) return;

        try {
            const all = await Api.getProducts();
            const related = all
                .filter(x => x.id !== product.id && x.category === product.category)
                .slice(0, 4);

            if (related.length === 0) {
                el.relatedSection.hidden = true;
                return;
            }

            el.related.innerHTML = related.map(r => {
                const url = Api.productUrl(r);
                const img = (r.images && r.images[0])
                    ? `<img src="${U.escapeHtml(r.images[0])}" alt="${U.escapeHtml(r.name)}" loading="lazy" />`
                    : `<span class="pd-emoji-slide">${U.escapeHtml(r.emoji || '🔧')}</span>`;

                return `
                    <article class="pd-related-card">
                        <a class="pd-related-link" href="${U.escapeHtml(url)}" aria-label="${U.escapeHtml(r.name)}"></a>
                        <div class="pd-related-img">${img}</div>
                        <div class="pd-related-info">
                            <h3 class="pd-related-name">${U.escapeHtml(r.name)}</h3>
                            <span class="pd-related-price">${U.formatPrice(r.price)}</span>
                        </div>
                    </article>`;
            }).join('');
        } catch (err) {
            console.warn('[product] related failed:', err);
            el.relatedSection.hidden = true;
        }
    }

    /* ============================================================
       Events — Gallery
       ============================================================ */
    if (el.galleryPrev) {
        el.galleryPrev.addEventListener('click', () => { currentImg--; renderGallery(); });
    }
    if (el.galleryNext) {
        el.galleryNext.addEventListener('click', () => { currentImg++; renderGallery(); });
    }

    document.addEventListener('keydown', e => {
        if (e.target.matches('input, textarea, select, [contenteditable]')) return;
        if (e.key === 'ArrowRight') { currentImg--; renderGallery(); }
        else if (e.key === 'ArrowLeft') { currentImg++; renderGallery(); }
    });

    /* ============================================================
       Events — Add to cart
       ============================================================ */
    el.actions.addEventListener('click', e => {
        const btn = e.target.closest('button[data-id]');
        if (!btn) return;

        const id = parseInt(btn.dataset.id, 10);
        if (!id) return;

        if (btn.classList.contains('pd-add-btn'))       Cart.add(id);
        else if (btn.classList.contains('pd-qty-plus'))  Cart.plus(id);
        else if (btn.classList.contains('pd-qty-minus')) Cart.minus(id);
        else if (btn.classList.contains('pd-qty-trash')) Cart.remove(id);
        else return;

        updateActions();
    });

    /* ============================================================
       Init
       ============================================================ */
    async function init() {
        const { id, slug } = getParams();

        if (!id && !slug) {
            window.location.replace('products.html');
            return;
        }

        try {
            let p = null;

            // اول با slug امتحان کن (URL تمیزتر)، بعد با id
            if (slug && Api.getProductBySlug) {
                p = await Api.getProductBySlug(slug);
            }
            if (!p && id) {
                p = await Api.getProductById(id);
            }

            if (!p) {
                if (el.loading) {
                    el.loading.innerHTML = `
                        <h2 style="color:#fff;margin-bottom:.5rem">محصول یافت نشد</h2>
                        <p style="color:rgba(255,255,255,.6);margin-bottom:1rem">ممکن است محصول حذف شده باشد.</p>
                        <a href="products.html" class="btn-cta">بازگشت به لیست محصولات</a>`;
                }
                return;
            }

            if (el.loading) el.loading.hidden = true;
            if (el.content) el.content.hidden = false;

            renderProduct(p);
            renderRelated();
        } catch (err) {
            console.error('[product.js] error:', err);
            if (el.loading) {
                el.loading.innerHTML = `
                    <h2 style="color:#fff;margin-bottom:.5rem">خطا در بارگذاری</h2>
                    <p style="color:rgba(255,255,255,.6)">لطفاً دوباره تلاش کنید.</p>`;
            }
        }
    }

    init();
})();