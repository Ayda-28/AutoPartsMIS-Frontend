/* ============================================================================
   صفحه لیست محصولات — فیلتر، جستجو، سبد، URL Sync
   ============================================================================ */
   (function () {
    'use strict';

    const U = window.IkriUtil;
    const Api = window.IkriApi;
    const Cart = window.IkriCart;

    /* ---------- DOM ---------- */
    const grid = document.getElementById('productsGrid');
    if (!grid) return;

    const noResults    = document.getElementById('noResults');
    const resultsCount = document.getElementById('resultsCount');
    const searchInput  = document.getElementById('searchInput');
    const carFilter    = document.getElementById('carFilter');
    const categoryFilter = document.getElementById('categoryFilter');
    const resetBtn     = document.getElementById('resetBtn');
    const listJsonLd   = document.getElementById('listJsonLd');

    let allProducts = [];
    let searchDebounce = null;

    const state = { search: '', carType: '', category: '' };

    /* ---------- URL Params ---------- */
    (function loadUrlParams() {
        const params = new URLSearchParams(window.location.search);
        state.carType  = params.get('car') || '';
        state.category = params.get('category') || '';
        state.search   = params.get('q') || '';
    })();

    function syncUrl() {
        const params = new URLSearchParams();
        if (state.search)   params.set('q', state.search);
        if (state.carType)  params.set('car', state.carType);
        if (state.category) params.set('category', state.category);
        const qs = params.toString();
        const url = qs ? window.location.pathname + '?' + qs : window.location.pathname;
        history.replaceState({}, '', url);
    }

    /* ---------- Action HTML ---------- */
    function getActionHTML(productId) {
        const qty = Cart.getQty(productId);
        if (qty === 0) {
            return `<button type="button" class="add-to-cart" data-id="${productId}" aria-label="افزودن به سبد خرید">افزودن به سبد</button>`;
        }
        return `
            <div class="qty-control" role="group" aria-label="کنترل تعداد در سبد">
                <button type="button" class="qty-btn qty-plus" data-id="${productId}" aria-label="افزایش تعداد">+</button>
                <span class="qty-count" aria-live="polite">${U.toFa(qty)}</span>
                <button type="button" class="qty-btn qty-minus" data-id="${productId}" aria-label="کاهش تعداد">−</button>
                <button type="button" class="qty-btn qty-trash" data-id="${productId}" aria-label="حذف از سبد">🗑</button>
            </div>`;
    }

    /* ---------- Card HTML ---------- */
    function cardHTML(p) {
        const url = Api.productUrl(p);
        const badge = U.escapeHtml(p.carType.join(' / '));
        const imgHTML = (p.images && p.images.length > 0)
            ? `<img src="${U.escapeHtml(p.images[0])}" alt="${U.escapeHtml(p.name)}" loading="lazy" width="700" height="700" />`
            : `<span class="product-emoji" aria-hidden="true">${U.escapeHtml(p.emoji || '')}</span>`;

        return `
            <article class="product-card">
                <a class="product-card-link" href="${U.escapeHtml(url)}" aria-label="مشاهده جزئیات ${U.escapeHtml(p.name)}"></a>
                <div class="product-image">
                    ${imgHTML}
                    <span class="product-badge">${badge}</span>
                </div>
                <div class="product-info">
                    <h3 class="product-name">${U.escapeHtml(p.name)}</h3>
                    ${p.description ? `<p class="product-desc">${U.escapeHtml(p.description)}</p>` : ''}
                    <span class="product-category">${U.escapeHtml(p.category)}</span>
                    <div class="product-footer">
                        <span class="product-price">${U.formatPrice(p.price)}</span>
                        <div class="product-actions" data-product-id="${p.id}">
                            ${getActionHTML(p.id)}
                        </div>
                    </div>
                </div>
            </article>`;
    }

    /* ---------- Render ---------- */
    function renderProducts() {
        const q = U.normalize(state.search);
        const filtered = allProducts.filter(p => {
            const matchSearch = !q
                || U.normalize(p.name).includes(q)
                || U.normalize(p.description).includes(q)
                || U.normalize(p.fullDesc || '').includes(q)
                || U.normalize(p.category).includes(q)
                || (p.carType || []).some(c => U.normalize(c).includes(q));

            const matchCar = !state.carType || (p.carType || []).includes(state.carType);
            const matchCat = !state.category || p.category === state.category;
            return matchSearch && matchCar && matchCat;
        });

        resultsCount.textContent = filtered.length === 0
            ? 'هیچ محصولی مطابق فیلترها پیدا نشد'
            : `${U.toFa(filtered.length)} محصول یافت شد`;

        if (filtered.length === 0) {
            grid.innerHTML = '';
            noResults.hidden = false;
            updateListJsonLd([]);
            return;
        }
        noResults.hidden = true;
        grid.innerHTML = filtered.map(cardHTML).join('');
        updateListJsonLd(filtered);
    }

    /* ---------- ItemList JSON-LD ---------- */
    function updateListJsonLd(items) {
        if (!listJsonLd) return;
        const data = {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            itemListElement: items.slice(0, 50).map((p, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                url: window.IkriApi.productCanonical(p),
                name: p.name
            }))
        };
        listJsonLd.textContent = JSON.stringify(data);
    }

    /* ---------- Update Card Actions ---------- */
    function updateCardActions(productId) {
        const container = grid.querySelector(`.product-actions[data-product-id="${productId}"]`);
        if (container) container.innerHTML = getActionHTML(productId);
    }

    /* ---------- Cart Click ---------- */
    function handleCartClick(btn) {
        const id = parseInt(btn.dataset.id, 10);
        if (!id) return false;

        if (btn.classList.contains('add-to-cart')) Cart.add(id);
        else if (btn.classList.contains('qty-plus')) Cart.plus(id);
        else if (btn.classList.contains('qty-minus')) Cart.minus(id);
        else if (btn.classList.contains('qty-trash')) Cart.remove(id);
        else return false;

        updateCardActions(id);
        return true;
    }

    /* ---------- Events ---------- */
    searchInput.addEventListener('input', e => {
        clearTimeout(searchDebounce);
        searchDebounce = setTimeout(() => {
            state.search = e.target.value.trim();
            syncUrl();
            renderProducts();
        }, 200);
    });

    carFilter.addEventListener('change', e => {
        state.carType = e.target.value;
        syncUrl();
        renderProducts();
    });

    categoryFilter.addEventListener('change', e => {
        state.category = e.target.value;
        syncUrl();
        renderProducts();
    });

    resetBtn.addEventListener('click', () => {
        state.search = ''; state.carType = ''; state.category = '';
        searchInput.value = ''; carFilter.value = ''; categoryFilter.value = '';
        history.replaceState({}, '', window.location.pathname);
        renderProducts();
    });

    grid.addEventListener('click', e => {
        const btn = e.target.closest('button');
        if (btn && btn.dataset.id) {
            if (handleCartClick(btn)) { e.preventDefault(); e.stopPropagation(); return; }
        }
    });

    /* ---------- Init ---------- */
    async function init() {
        // پر کردن فیلترها با API
        try {
            const [cats, cars] = await Promise.all([Api.getCategories(), Api.getCars()]);
            cats.forEach(c => {
                const name = typeof c === 'string' ? c : c.name;
                const opt = document.createElement('option');
                opt.value = name; opt.textContent = name;
                categoryFilter.appendChild(opt);
            });
            cars.forEach(c => {
                const name = typeof c === 'string' ? c : c.name;
                const opt = document.createElement('option');
                opt.value = name; opt.textContent = name;
                carFilter.appendChild(opt);
            });
        } catch (err) { console.error(err); }

        try {
            allProducts = await Api.getProducts();
        } catch (err) {
            resultsCount.textContent = 'خطا در بارگذاری محصولات';
            return;
        }

        searchInput.value = state.search;
        carFilter.value = state.carType;
        categoryFilter.value = state.category;

        renderProducts();
    }

    init();
})();