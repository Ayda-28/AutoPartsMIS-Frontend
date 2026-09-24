/* ============================================================================
   صفحه سبد خرید — منطق اختصاصی
   - استفاده از IkriCart (ماژول موجود)
   - استفاده از IkriApi برای گرفتن اطلاعات محصولات
   - استفاده از IkriUtil برای ابزارها
   ============================================================================ */
   (function () {
    'use strict';

    const U    = window.IkriUtil;
    const Api  = window.IkriApi;
    const Cart = window.IkriCart;

    /* ------------------------------------------------------------
       هزینه ارسال — این مقدار رو می‌تونی هر وقت خواستی عوض کنی
       یا بعداً از API بگیری
       ------------------------------------------------------------ */
    const SHIPPING_COST = 140000;      // تومان
    const FREE_SHIPPING_THRESHOLD = 0; // اگر بذاری مثلاً 5000000، بالای این مبلغ ارسال رایگان می‌شه

    /* ---------- DOM ---------- */
    const cartLayout      = document.getElementById('cartLayout');
    const emptyCart       = document.getElementById('emptyCart');
    const cartItemsEl     = document.getElementById('cartItems');
    const cartItemsCount  = document.getElementById('cartItemsCount');
    const summaryTotalQty = document.getElementById('summaryTotalQty');
    const summarySubtotal = document.getElementById('summarySubtotal');
    const summaryShipping = document.getElementById('summaryShipping');
    const summaryTotal    = document.getElementById('summaryTotal');
    const submitBtn       = document.getElementById('submitOrderBtn');
    const clearCartBtn    = document.getElementById('clearCartBtn');

    if (!cartLayout || !cartItemsEl) return;

    /* ---------- State ---------- */
    let allProducts = [];  // از API میاد
    let currentCart = {};  // { productId: qty }

    /* ---------- Helpers ---------- */
    function formatPrice(price) {
        return U.toFa(price) + ' <small>تومان</small>';
    }

    function findProduct(id) {
        return allProducts.find(p => String(p.id) === String(id));
    }

    /* ---------- HTML آیتم ---------- */
    function itemHTML(product, qty) {
        const lineTotal = product.price * qty;
        const url = Api.productUrl(product);

        const imgHTML = (product.images && product.images.length > 0)
            ? `<img src="${U.escapeHtml(product.images[0])}" alt="${U.escapeHtml(product.name)}" loading="lazy" />`
            : `<span class="cart-item-emoji" aria-hidden="true">${U.escapeHtml(product.emoji || '')}</span>`;

        return `
            <article class="cart-item" data-id="${product.id}">
                <a class="cart-item-image" href="${U.escapeHtml(url)}" aria-label="مشاهده ${U.escapeHtml(product.name)}">
                    ${imgHTML}
                </a>

                <div class="cart-item-info">
                    <a class="cart-item-name" href="${U.escapeHtml(url)}">${U.escapeHtml(product.name)}</a>
                    <span class="cart-item-category">${U.escapeHtml(product.category)}</span>
                    <div class="cart-item-unit">
                        قیمت واحد: <strong>${formatPrice(product.price)}</strong>
                    </div>
                </div>

                <div class="cart-item-actions">
                    <div class="cart-item-total">${formatPrice(lineTotal)}</div>

                    <div class="qty-control" role="group" aria-label="کنترل تعداد ${U.escapeHtml(product.name)}">
                        <button type="button" class="qty-btn qty-plus"  data-id="${product.id}" aria-label="افزایش">+</button>
                        <span class="qty-count" aria-live="polite">${U.toFa(qty)}</span>
                        <button type="button" class="qty-btn qty-minus" data-id="${product.id}" aria-label="کاهش">−</button>
                        <button type="button" class="qty-btn qty-trash" data-id="${product.id}" aria-label="حذف از سبد">🗑</button>
                    </div>
                </div>
            </article>`;
    }

    /* ---------- محاسبه مجموع ---------- */
    function computeTotals() {
        let totalQty = 0;
        let subtotal = 0;

        Object.keys(currentCart).forEach(id => {
            const product = findProduct(id);
            if (!product) return;
            const qty = currentCart[id];
            totalQty += qty;
            subtotal += product.price * qty;
        });

        // هزینه ارسال
        let shipping = 0;
        if (totalQty > 0) {
            // اگر آستانه ارسال رایگان تنظیم شده و ازش رد شدیم → رایگان
            if (FREE_SHIPPING_THRESHOLD > 0 && subtotal >= FREE_SHIPPING_THRESHOLD) {
                shipping = 0;
            } else {
                shipping = SHIPPING_COST;
            }
        }

        const total = subtotal + shipping;

        return { totalQty, subtotal, shipping, total };
    }

    /* ---------- رندر کل سبد ---------- */
    function renderCart() {
        // محصولاتی که هنوز توی دیتابیس پیدا نشدن (شاید API هنوز لود نشده) رو رد کن
        const validIds = Object.keys(currentCart).filter(id => findProduct(id));

        // سبد خالی
if (validIds.length === 0) {
    cartItemsEl.innerHTML = '';
    cartItemsCount.textContent = '۰ محصول در سبد';
    if (clearCartBtn) clearCartBtn.hidden = true;   // ← مخفی کردن دکمه
    cartLayout.hidden = true;
    emptyCart.hidden = false;
    return;
}

emptyCart.hidden = true;
cartLayout.hidden = false;
if (clearCartBtn) clearCartBtn.hidden = false;      // ← نمایش دکمه

        // لیست آیتم‌ها
        cartItemsEl.innerHTML = validIds
            .map(id => itemHTML(findProduct(id), currentCart[id]))
            .join('');

        // تعداد اقلام
        cartItemsCount.textContent = `${U.toFa(validIds.length)} محصول در سبد`;

        // خلاصه
        const { totalQty, subtotal, shipping, total } = computeTotals();

        summaryTotalQty.textContent = U.toFa(totalQty);
        summarySubtotal.innerHTML   = formatPrice(subtotal);

        // هزینه ارسال
        if (shipping === 0) {
            summaryShipping.textContent = 'رایگان';
            summaryShipping.style.color = '#4caf50';
        } else {
            summaryShipping.innerHTML   = formatPrice(shipping);
            summaryShipping.style.color = '';
        }

        summaryTotal.innerHTML = formatPrice(total);
    }

    /* ---------- Event: کلیک روی دکمه‌های سبد (Event Delegation) ---------- */
    cartItemsEl.addEventListener('click', e => {
        const btn = e.target.closest('button');
        if (!btn || !btn.dataset.id) return;

        const id = parseInt(btn.dataset.id, 10);
        if (isNaN(id)) return;

        if (btn.classList.contains('qty-plus'))       Cart.plus(id);
        else if (btn.classList.contains('qty-minus')) Cart.minus(id);
        else if (btn.classList.contains('qty-trash')) Cart.remove(id);
    });

    /* ---------- Event: ثبت سفارش ---------- */
    if (submitBtn) {
        submitBtn.addEventListener('click', () => {
            const { totalQty, subtotal, shipping, total } = computeTotals();

            if (totalQty === 0) {
                alert('سبد خرید شما خالی است.');
                return;
            }

            // ساخت آرایه‌ی آیتم‌های نهایی برای مرحله‌ی بعد
            const items = Object.keys(currentCart)
                .map(id => {
                    const product = findProduct(id);
                    if (!product) return null;
                    const qty = currentCart[id];
                    return {
                        id: product.id,
                        slug: product.slug,
                        name: product.name,
                        price: product.price,
                        qty,
                        lineTotal: product.price * qty,
                        image: (product.images && product.images[0]) || null,
                        emoji: product.emoji || null
                    };
                })
                .filter(Boolean);

            // ذخیره‌ی پیش‌نویس سفارش برای صفحه‌ی بعد
            try {
                localStorage.setItem('ikri_order_draft', JSON.stringify({
                    items,
                    totalQty,
                    subtotal,     // ← جمع اقلام
                    shipping,     // ← هزینه ارسال
                    total,        // ← مبلغ قابل پرداخت (subtotal + shipping)
                    createdAt: new Date().toISOString()
                }));
            } catch (err) {
                console.warn('خطا در ذخیره پیش‌نویس سفارش:', err);
            }

            // ⬇️ هدایت به مرحله‌ی بعدی
            // بعداً که صفحه‌ی پرداخت/تکمیل اطلاعات رو ساختی، این خط رو جایگزین کن:
            window.location.href = 'checkout.html';
        });
    }


    /* ---------- Event: پاک کردن کل سبد ---------- */
if (clearCartBtn) {
    clearCartBtn.addEventListener('click', () => {
        // اگر سبد خالی بود، کاری نکن
        const itemCount = Object.keys(currentCart).length;
        if (itemCount === 0) return;

        // تأیید از کاربر
        const ok = confirm(
            `آیا از پاک کردن همه‌ی ${U.toFa(itemCount)} محصول از سبد خرید مطمئن هستید؟`
        );
        if (!ok) return;

        // پاک کردن کل سبد
        Cart.clear();
    });
}

    /* ---------- Init ---------- */
    async function init() {
        // ۱) ابتدا محصولات رو از API بگیر
        try {
            allProducts = await Api.getProducts();
        } catch (err) {
            console.error('خطا در بارگذاری محصولات:', err);
        }

        // ۲) به سبد گوش بده — subscribe بلافاصله هم صدا زده می‌شه
        Cart.subscribe(function (items) {
            currentCart = items;
            renderCart();
        });
    }

    init();
})();