/* ============================================================================
   صفحه اختصاصی محصول
   ============================================================================ */
   (function () {
    'use strict';

    const U    = window.IkriUtil;
    const Api  = window.IkriApi;
    const Cart = window.IkriCart;
    const cfg  = window.SITE_CONFIG;

    /* ---------- DOM ---------- */
    const page = document.querySelector('[data-product-page]');
    if (!page) return;

    const els = {
        breadcrumbName: document.getElementById('breadcrumbName'),
        category:       document.getElementById('productCategory'),
        title:          document.getElementById('productTitle'),
        price:          document.getElementById('productPrice'),
        cars:           document.getElementById('productCars'),
        carsModels:     document.getElementById('productCarsModels'),
        desc:           document.getElementById('productDesc'),
        specs:          document.getElementById('productSpecs'),
        specsSection:   document.getElementById('productSpecsSection'),
        actions:        document.getElementById('productActions'),

        gallerySlide:   document.getElementById('gallerySlide'),
        galleryThumbs:  document.getElementById('galleryThumbs'),
        galleryCounter: document.getElementById('galleryCounter'),
        galleryPrev:    document.getElementById('galleryPrev'),
        galleryNext:    document.getElementById('galleryNext'),

        related:        document.getElementById('relatedGrid'),
        relatedSection: document.getElementById('relatedSection'),

        metaDesc:       document.querySelector('meta[name="description"]'),
        canonical:      document.querySelector('link[rel="canonical"]'),
        ogTitle:        document.querySelector('meta[property="og:title"]'),
        ogDesc:         document.querySelector('meta[property="og:description"]'),
        ogImage:        document.querySelector('meta[property="og:image"]'),
        ogUrl:          document.querySelector('meta[property="og:url"]'),
        twitterTitle:   document.querySelector('meta[name="twitter:title"]'),
        twitterDesc:    document.querySelector('meta[name="twitter:description"]'),
        twitterImage:   document.querySelector('meta[name="twitter:image"]'),
        productPrice:   document.querySelector('meta[property="product:price:amount"]'),

        jsonLd:         document.getElementById('productJsonLd'),
        breadcrumbLd:   document.getElementById('breadcrumbJsonLd'),

        loading:        document.getElementById('productLoading'),
        content:        document.getElementById('productContent')
    };

    let product = null;
    let currentImageIndex = 0;

    /* ============================================================
       Params
       ============================================================ */
    function getParams() {
        const params = new URLSearchParams(window.location.search);
        return {
            id: params.get('id')
        };
    }

    /* ============================================================
       ابزار
       ============================================================ */
    function absoluteUrl(url) {
        if (!url) return '';
        if (/^https?:\/\//i.test(url)) return url;
        return cfg.baseUrl + (url.charAt(0) === '/' ? url : '/' + url);
    }

    function initBackButton() {
        const backBtn = document.getElementById('backBtn');
        if (!backBtn) return;

        backBtn.addEventListener('click', function () {
            const referrer = document.referrer;
            const sameOrigin = referrer && referrer.indexOf(window.location.origin) === 0;

            if (sameOrigin && window.history.length > 1) {
                window.history.back();
            } else {
                window.location.href = 'products.html';
            }
        });
    }

    /* ============================================================
       Gallery
       ============================================================ */
    function renderGalleryImage() {
        if (!product || !els.gallerySlide) return;

        const images = (product.images && product.images.length > 0) ? product.images : [null];
        if (currentImageIndex < 0) currentImageIndex = images.length - 1;
        if (currentImageIndex >= images.length) currentImageIndex = 0;

        const src = images[currentImageIndex];
        if (src) {
            els.gallerySlide.innerHTML =
                `<img src="${U.escapeHtml(src)}" alt="${U.escapeHtml(product.name)} — تصویر ${currentImageIndex + 1}" />`;
        } else {
            els.gallerySlide.innerHTML =
                `<span class="emoji-slide" aria-hidden="true">${U.escapeHtml(product.emoji || '')}</span>`;
        }

        if (els.galleryCounter) {
            els.galleryCounter.textContent =
                `${U.toFa(currentImageIndex + 1)} از ${U.toFa(images.length)}`;
        }

        const multiple = images.length > 1;
        if (els.galleryPrev) els.galleryPrev.style.display = multiple ? '' : 'none';
        if (els.galleryNext) els.galleryNext.style.display = multiple ? '' : 'none';

        if (els.galleryThumbs) {
            els.galleryThumbs.querySelectorAll('.gallery-thumb').forEach((th, i) => {
                const active = i === currentImageIndex;
                th.classList.toggle('active', active);
                th.setAttribute('aria-current', active ? 'true' : 'false');
            });
        }
    }

    function buildGalleryThumbs() {
        if (!els.galleryThumbs) return;

        const images = (product.images && product.images.length > 0) ? product.images : [null];

        els.galleryThumbs.innerHTML = images.map((src, i) => {
            const inner = src
                ? `<img src="${U.escapeHtml(src)}" alt="" loading="lazy" />`
                : `<span class="emoji-slide" aria-hidden="true">${U.escapeHtml(product.emoji || '')}</span>`;

            return `<button type="button" class="gallery-thumb${i === 0 ? ' active' : ''}"
                        data-index="${i}"
                        aria-label="نمایش تصویر ${i + 1}"
                        aria-current="${i === 0 ? 'true' : 'false'}">${inner}</button>`;
        }).join('');

        els.galleryThumbs.querySelectorAll('.gallery-thumb').forEach(th => {
            th.addEventListener('click', () => {
                const idx = parseInt(th.dataset.index, 10);
                if (isNaN(idx)) return;
                currentImageIndex = idx;
                renderGalleryImage();
            });
        });
    }

    /* ============================================================
       Actions (سبد خرید)
       ============================================================ */
    function getActionHTML() {
        const qty = Cart.getQty(product.id);

        if (qty === 0) {
            return `<button type="button" class="add-to-cart btn-large" data-id="${product.id}">افزودن به سبد خرید</button>`;
        }

        return `
            <div class="qty-control qty-control-large" role="group" aria-label="کنترل تعداد">
                <button type="button" class="qty-btn qty-plus"  data-id="${product.id}" aria-label="افزایش">+</button>
                <span class="qty-count" aria-live="polite">${U.toFa(qty)}</span>
                <button type="button" class="qty-btn qty-minus" data-id="${product.id}" aria-label="کاهش">−</button>
                <button type="button" class="qty-btn qty-trash" data-id="${product.id}" aria-label="حذف از سبد">🗑</button>
            </div>`;
    }

    function updateActions() {
        if (!els.actions) return;
        els.actions.innerHTML = getActionHTML();
    }

    /* ============================================================
       Render Product
       ============================================================ */
    function renderProduct(p) {
        product = p;
        const canonicalUrl = Api.productCanonical(p);

        document.title = p.name + ' | ' + cfg.siteName;

        const metaDescriptionText =
            (p.description || p.name) + ' — خرید آنلاین با ضمانت اصالت.';
        const ogDescriptionText = p.description || p.name;

        if (els.metaDesc)     els.metaDesc.setAttribute('content', metaDescriptionText);
        if (els.canonical)    els.canonical.setAttribute('href', canonicalUrl);

        if (els.ogTitle)      els.ogTitle.setAttribute('content', p.name + ' | ' + cfg.siteName);
        if (els.ogDesc)       els.ogDesc.setAttribute('content', ogDescriptionText);
        if (els.ogUrl)        els.ogUrl.setAttribute('content', canonicalUrl);

        if (els.twitterTitle) els.twitterTitle.setAttribute('content', p.name + ' | ' + cfg.siteName);
        if (els.twitterDesc)  els.twitterDesc.setAttribute('content', ogDescriptionText);

        const ogImgAbsolute = absoluteUrl(p.images && p.images[0]);
        if (els.ogImage && ogImgAbsolute)      els.ogImage.setAttribute('content', ogImgAbsolute);
        if (els.twitterImage && ogImgAbsolute) els.twitterImage.setAttribute('content', ogImgAbsolute);

        if (els.productPrice) {
            els.productPrice.setAttribute('content', String(p.price * 10)); // تومان → ریال
        }

        if (els.breadcrumbName) {
            els.breadcrumbName.textContent = p.name;
            els.breadcrumbName.setAttribute('aria-current', 'page');
        }

        if (els.category) els.category.textContent = p.category || '';
        if (els.title)    els.title.textContent    = p.name;
        if (els.price)    els.price.innerHTML      = U.formatPrice(p.price);

        if (els.cars) {
            els.cars.innerHTML = (p.carType || [])
                .map(c => `<span class="car-chip">${U.escapeHtml(c)}</span>`)
                .join('');
        }

        if (els.carsModels) {
            els.carsModels.textContent =
                p.carModels ? `تیپ‌های سازگار: ${p.carModels}` : '';
        }

        if (els.desc) els.desc.textContent = p.fullDesc || p.description || '';

        if (els.specs && els.specsSection) {
            if (p.specs && Object.keys(p.specs).length > 0) {
                els.specs.innerHTML =
                    '<caption class="sr-only">مشخصات فنی ' + U.escapeHtml(p.name) + '</caption>'
                    + Object.entries(p.specs)
                        .map(([k, v]) =>
                            `<tr><th scope="row">${U.escapeHtml(k)}</th><td>${U.escapeHtml(v)}</td></tr>`)
                        .join('');
                els.specsSection.style.display = '';
            } else {
                els.specsSection.style.display = 'none';
            }
        }

        updateActions();
        buildGalleryThumbs();
        renderGalleryImage();
        updateJsonLd(p);
        updateBreadcrumbJsonLd(p);
    }

    /* ============================================================
       JSON-LD Product
       ============================================================ */
    function updateJsonLd(p) {
        if (!els.jsonLd) return;

        const url = Api.productCanonical(p);
        const validUntil = new Date(Date.now() + 365 * 24 * 3600 * 1000)
            .toISOString().slice(0, 10);

        const data = {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: p.name,
            description: p.fullDesc || p.description || '',
            category: p.category,
            sku: p.sku || String(p.id),
            mpn: p.mpn || String(p.id),
            mainEntityOfPage: url,
            brand: {
                '@type': 'Brand',
                name: (p.specs && p.specs['برند']) || cfg.siteNameShort
            },
            offers: {
                '@type': 'Offer',
                priceCurrency: cfg.currency || 'IRR',
                price: String(p.price * 10),
                priceValidUntil: validUntil,
                availability: 'https://schema.org/InStock',
                url: url,
                itemCondition: 'https://schema.org/NewCondition',
                seller: {
                    '@type': 'Organization',
                    name: cfg.siteName
                }
            }
        };

        if (p.images && p.images.length > 0) {
            data.image = p.images.map(absoluteUrl);
        }

        els.jsonLd.textContent = JSON.stringify(data);
    }

    /* ============================================================
       JSON-LD Breadcrumb
       ============================================================ */
    function updateBreadcrumbJsonLd(p) {
        if (!els.breadcrumbLd) return;

        const url = Api.productCanonical(p);

        const data = {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'خانه',        item: cfg.baseUrl + '/' },
                { '@type': 'ListItem', position: 2, name: 'همه محصولات', item: cfg.baseUrl + '/products.html' },
                { '@type': 'ListItem', position: 3, name: p.name,        item: url }
            ]
        };

        els.breadcrumbLd.textContent = JSON.stringify(data);
    }

    /* ============================================================
       Related Products
       ============================================================ */
    async function renderRelated() {
        if (!els.related || !product) return;

        try {
            const all = await Api.getProducts();

            const related = all
                .filter(x => x.id !== product.id && x.category === product.category)
                .slice(0, 4);

            if (related.length === 0) {
                if (els.relatedSection) els.relatedSection.hidden = true;
                return;
            }

            els.related.innerHTML = related.map(r => {
                const url = Api.productUrl(r);
                const img = (r.images && r.images[0])
                    ? `<img src="${U.escapeHtml(r.images[0])}" alt="${U.escapeHtml(r.name)}" loading="lazy" />`
                    : `<span class="product-emoji" aria-hidden="true">${U.escapeHtml(r.emoji || '')}</span>`;

                return `
                    <article class="product-card">
                        <a class="product-card-link" href="${U.escapeHtml(url)}" aria-label="${U.escapeHtml(r.name)}"></a>
                        <div class="product-image">${img}</div>
                        <div class="product-info">
                            <h3 class="product-name">${U.escapeHtml(r.name)}</h3>
                            <div class="product-footer">
                                <span class="product-price">${U.formatPrice(r.price)}</span>
                            </div>
                        </div>
                    </article>`;
            }).join('');
        } catch (_) {
            if (els.relatedSection) els.relatedSection.hidden = true;
        }
    }

    /* ============================================================
       Events
       ============================================================ */
    if (els.actions) {
        els.actions.addEventListener('click', e => {
            const btn = e.target.closest('button');
            if (!btn || !btn.dataset.id) return;

            const id = parseInt(btn.dataset.id, 10);
            if (isNaN(id)) return;

            if (btn.classList.contains('add-to-cart'))      Cart.add(id);
            else if (btn.classList.contains('qty-plus'))    Cart.plus(id);
            else if (btn.classList.contains('qty-minus'))   Cart.minus(id);
            else if (btn.classList.contains('qty-trash'))   Cart.remove(id);

            updateActions();
        });
    }

    if (els.galleryPrev) {
        els.galleryPrev.addEventListener('click', () => { currentImageIndex--; renderGalleryImage(); });
    }
    if (els.galleryNext) {
        els.galleryNext.addEventListener('click', () => { currentImageIndex++; renderGalleryImage(); });
    }

    document.addEventListener('keydown', e => {
        if (e.target.matches('input, textarea, select, [contenteditable]')) return;
        if (e.key === 'ArrowRight')      { currentImageIndex++; renderGalleryImage(); }
        else if (e.key === 'ArrowLeft')  { currentImageIndex--; renderGalleryImage(); }
    });

    /* ============================================================
       Init
       ============================================================ */
    async function init() {
        initBackButton();

        const { id } = getParams();

        if (!id) {
            window.location.replace('products.html');
            return;
        }

        try {
            const p = await Api.getProductById(id);

            if (!p) {
                if (els.loading) {
                    els.loading.innerHTML =
                        '<h2>محصول یافت نشد</h2>' +
                        '<p>ممکن است محصول حذف شده باشد.</p>' +
                        '<a href="products.html" class="btn-cta">بازگشت به لیست محصولات</a>';
                }
                return;
            }

            if (els.loading) els.loading.hidden = true;
            if (els.content) {
                els.content.hidden = false;
                els.content.removeAttribute('hidden'); // در برابر CSS مقاوم‌تر باش
            }

            renderProduct(p);
            renderRelated();
        } catch (err) {
            console.error('[product.js] error:', err);
            if (els.loading) {
                els.loading.innerHTML =
                    '<h2>خطا در بارگذاری محصول</h2>' +
                    '<p>لطفاً دوباره تلاش کنید.</p>';
            }
        }
    }

    init();
})();