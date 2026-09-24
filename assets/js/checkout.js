/* ============================================================================
   صفحه تکمیل اطلاعات و ثبت سفارش
   - خواندن پیش‌نویس سفارش از localStorage
   - اعتبارسنجی فرم (نام، تلفن، کدپستی، آدرس، ...)
   - ذخیره اطلاعات نهایی و هدایت به درگاه پرداخت
   ============================================================================ */
   (function () {
    'use strict';

    const U    = window.IkriUtil;
    const Cart = window.IkriCart;

    /* ---------- DOM ---------- */
    const checkoutLayout = document.getElementById('checkoutLayout');
    const emptyCheckout  = document.getElementById('emptyCheckout');
    const form           = document.getElementById('checkoutForm');
    const payBtn         = document.getElementById('payBtn');

    const summaryItems    = document.getElementById('summaryItems');
    const summaryTotalQty = document.getElementById('summaryTotalQty');
    const summarySubtotal = document.getElementById('summarySubtotal');
    const summaryShipping = document.getElementById('summaryShipping');
    const summaryTotal    = document.getElementById('summaryTotal');

    if (!checkoutLayout || !form) return;

    /* ---------- State ---------- */
    let draft = null; // { items, totalQty, subtotal, shipping, total }

    /* ---------- Helpers ---------- */
    function formatPrice(price) {
        return U.toFa(price) + ' <small>تومان</small>';
    }

    /* ============================================================
       خواندن پیش‌نویس سفارش
       ============================================================ */
    function loadDraft() {
        try {
            const raw = localStorage.getItem('ikri_order_draft');
            if (!raw) return null;
            const data = JSON.parse(raw);
            if (!data || !Array.isArray(data.items) || data.items.length === 0) return null;
            return data;
        } catch (e) {
            console.error('خطا در خواندن پیش‌نویس سفارش:', e);
            return null;
        }
    }

    /* ============================================================
       رندر خلاصه سفارش
       ============================================================ */
    function renderSummary() {
        if (!draft) return;

        // لیست محصولات
        summaryItems.innerHTML = draft.items.map(item => {
            const imgHTML = item.image
                ? `<img src="${U.escapeHtml(item.image)}" alt="${U.escapeHtml(item.name)}" loading="lazy" />`
                : `<span class="summary-item-emoji" aria-hidden="true">${U.escapeHtml(item.emoji || '')}</span>`;

            return `
                <div class="summary-item">
                    <div class="summary-item-img">${imgHTML}</div>
                    <div class="summary-item-info">
                        <span class="summary-item-name" title="${U.escapeHtml(item.name)}">${U.escapeHtml(item.name)}</span>
                        <span class="summary-item-qty">
                            تعداد: <strong>${U.toFa(item.qty)}</strong> × ${U.toFa(item.price)} تومان
                        </span>
                    </div>
                    <span class="summary-item-price">${formatPrice(item.lineTotal)}</span>
                </div>`;
        }).join('');

        // جمع‌ها
        summaryTotalQty.textContent = U.toFa(draft.totalQty);
        summarySubtotal.innerHTML   = formatPrice(draft.subtotal);

        if (draft.shipping === 0) {
            summaryShipping.textContent = 'رایگان';
            summaryShipping.style.color = '#4caf50';
        } else {
            summaryShipping.innerHTML   = formatPrice(draft.shipping);
            summaryShipping.style.color = '';
        }

        summaryTotal.innerHTML = formatPrice(draft.total);
    }

    /* ============================================================
       نمایش حالت‌ها
       ============================================================ */
    function showEmpty() {
        checkoutLayout.hidden = true;
        emptyCheckout.hidden = false;
    }
    function showForm() {
        emptyCheckout.hidden = true;
        checkoutLayout.hidden = false;
        renderSummary();
    }

    /* ============================================================
       اعتبارسنجی فرم
       ============================================================ */

    // تبدیل اعداد فارسی به انگلیسی
    function toEnDigits(str) {
        const fa = '۰۱۲۳۴۵۶۷۸۹';
        const ar = '٠١٢٣٤٥٦٧٨٩';
        return String(str)
            .replace(/[۰-۹]/g, d => fa.indexOf(d))
            .replace(/[٠-٩]/g, d => ar.indexOf(d));
    }

    const validators = {
        firstName: v => v.trim().length >= 2 ? '' : 'نام را وارد کنید (حداقل ۲ حرف)',
        lastName:  v => v.trim().length >= 2 ? '' : 'نام خانوادگی را وارد کنید (حداقل ۲ حرف)',
        phone: v => {
            const n = toEnDigits(v).replace(/\D/g, '');
            if (!n) return 'شماره تماس را وارد کنید';
            if (!/^09\d{9}$/.test(n)) return 'شماره موبایل معتبر نیست (مثال: ۰۹۱۲۳۴۵۶۷۸۹)';
            return '';
        },
        postalCode: v => {
            const n = toEnDigits(v).replace(/\D/g, '');
            if (!n) return 'کد پستی را وارد کنید';
            if (!/^\d{10}$/.test(n)) return 'کد پستی باید ۱۰ رقم باشد';
            return '';
        },
        province: v => v ? '' : 'استان را انتخاب کنید',
        city:     v => v.trim() ? '' : 'شهر را وارد کنید',
        address:  v => v.trim().length >= 5 ? '' : 'آدرس کامل را وارد کنید (حداقل ۵ حرف)',
        plaque:   v => v.trim() ? '' : 'پلاک را وارد کنید'
    };

    function setFieldError(fieldId, message) {
        const input = document.getElementById(fieldId);
        if (!input) return;
        const group = input.closest('.form-group');
        const errorEl = form.querySelector(`[data-error-for="${fieldId}"]`);

        if (message) {
            group?.classList.add('has-error');
            if (errorEl) {
                errorEl.textContent = message;
                errorEl.classList.add('visible');
            }
            input.setAttribute('aria-invalid', 'true');
        } else {
            group?.classList.remove('has-error');
            if (errorEl) {
                errorEl.textContent = '';
                errorEl.classList.remove('visible');
            }
            input.removeAttribute('aria-invalid');
        }
    }

    function validateField(fieldId) {
        const input = document.getElementById(fieldId);
        if (!input) return true;

        const validator = validators[fieldId];
        if (!validator) return true;

        const error = validator(input.value);
        setFieldError(fieldId, error);
        return !error;
    }

    function validateForm() {
        let valid = true;
        let firstInvalid = null;

        Object.keys(validators).forEach(fieldId => {
            const ok = validateField(fieldId);
            if (!ok) {
                valid = false;
                if (!firstInvalid) firstInvalid = document.getElementById(fieldId);
            }
        });

        if (firstInvalid) {
            firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => firstInvalid.focus({ preventScroll: true }), 300);
        }

        return valid;
    }

    // اعتبارسنجی هم‌زمان با تایپ/بلور
    Object.keys(validators).forEach(fieldId => {
        const input = document.getElementById(fieldId);
        if (!input) return;

        // فقط بعد از یک بار خطا گرفتن، شروع به اعتبارسنجی زنده کن
        let touched = false;

        input.addEventListener('blur', () => {
            touched = true;
            validateField(fieldId);
        });

        input.addEventListener('input', () => {
            if (touched) validateField(fieldId);
        });

        input.addEventListener('change', () => {
            touched = true;
            validateField(fieldId);
        });
    });

    /* ============================================================
       اعتبارسنجی فقط اعداد
       ============================================================ */
    const phoneInput = document.getElementById('phone');
    if (phoneInput) {
        phoneInput.addEventListener('input', e => {
            e.target.value = toEnDigits(e.target.value).replace(/\D/g, '').slice(0, 11);
        });
    }
    const postalInput = document.getElementById('postalCode');
    if (postalInput) {
        postalInput.addEventListener('input', e => {
            e.target.value = toEnDigits(e.target.value).replace(/\D/g, '').slice(0, 10);
        });
    }

    /* ============================================================
       جمع‌آوری داده‌های فرم
       ============================================================ */
    function collectFormData() {
        const get = id => (document.getElementById(id)?.value || '').trim();

        return {
            firstName:  get('firstName'),
            lastName:   get('lastName'),
            fullName:   get('firstName') + ' ' + get('lastName'),
            phone:      toEnDigits(get('phone')),
            postalCode: toEnDigits(get('postalCode')),
            province:   get('province'),
            city:       get('city'),
            address:    get('address'),
            plaque:     get('plaque'),
            unit:       get('unit'),
            floor:      get('floor'),
            notes:      get('notes')
        };
    }

    /* ============================================================
       ثبت سفارش و پرداخت
       ============================================================ */
    function submitOrder() {
        if (!draft) {
            alert('اطلاعات سفارش پیدا نشد. لطفاً به سبد خرید برگردید.');
            return;
        }

        if (!validateForm()) {
            // فقط به کاربر بگو خطا داره
            return;
        }

        const customer = collectFormData();

        // ساختار نهایی سفارش
        const order = {
            orderId: 'IKRI-' + Date.now(),
            customer,
            items: draft.items,
            totalQty: draft.totalQty,
            subtotal: draft.subtotal,
            shipping: draft.shipping,
            total: draft.total,
            createdAt: new Date().toISOString()
        };

        // ذخیره سفارش نهایی برای صفحه‌ی پرداخت
        try {
            localStorage.setItem('ikri_final_order', JSON.stringify(order));
        } catch (e) {
            console.error('خطا در ذخیره سفارش:', e);
            alert('خطا در ذخیره اطلاعات. لطفاً دوباره تلاش کنید.');
            return;
        }

        // ⬇️ هدایت به صفحه‌ی پرداخت
        // بعداً که صفحه‌ی پرداخت رو ساختی، این خط رو جایگزین کن:
        // window.location.href = 'payment.html';

        // موقت تا ساخت صفحه‌ی پرداخت:
        alert(`سفارش ${order.orderId} با موفقیت ثبت شد.\nمبلغ قابل پرداخت: ${draft.total.toLocaleString('fa-IR')} تومان`);
        console.log('ikri_final_order:', order);
    }

    /* ============================================================
       Init
       ============================================================ */
    function init() {
        draft = loadDraft();

        if (!draft) {
            showEmpty();
            return;
        }

        showForm();

        // دکمه ثبت و پرداخت
        if (payBtn) {
            payBtn.addEventListener('click', submitOrder);
        }

        // Enter در فرم → ثبت (به‌جای رفرش)
        form.addEventListener('submit', e => {
            e.preventDefault();
            submitOrder();
        });
    }

    init();
})();