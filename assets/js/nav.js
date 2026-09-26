/* ============================================================================
   اسکریپت مشترک همه صفحات — منو، همبرگر، سبد خرید
   ============================================================================ */
   (function () {
    'use strict';

    /* ---------- امنیت و ابزارهای عمومی (سراسری) ---------- */
    window.IkriUtil = {
        toFa: function (num) {
            return Number(num).toLocaleString('fa-IR');
        },
        formatPrice: function (price) {
            return Number(price).toLocaleString('fa-IR') + ' <small>تومان</small>';
        },
        escapeHtml: function (str) {
            return String(str == null ? '' : str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        },
        normalize: function (s) {
            return String(s == null ? '' : s)
                .toLowerCase()
                .replace(/ي/g, 'ی')
                .replace(/ك/g, 'ک')
                .replace(/[\u064B-\u0652\u0640]/g, '')
                .replace(/\u200c/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
        }
    };

    /* ---------- Nav ---------- */
    function initNav() {
        const hamburger = document.getElementById('hamburgerBtn');
        const navMenu = document.getElementById('navMenu');
        if (!hamburger || !navMenu) return;

        hamburger.addEventListener('click', function () {
            const isOpen = navMenu.classList.toggle('active');
            hamburger.classList.toggle('active', isOpen);
            hamburger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
            hamburger.setAttribute('aria-label', isOpen ? 'بستن منو' : 'باز کردن منو');
        });

        const dropdownToggle = navMenu.querySelector('.dropdown > a');
        if (dropdownToggle) {
            dropdownToggle.setAttribute('aria-haspopup', 'true');
            dropdownToggle.setAttribute('aria-expanded', 'false');

            dropdownToggle.addEventListener('click', function (e) {
                if (window.innerWidth <= 600) {
                    e.preventDefault();
                    const parent = this.parentElement;
                    const isOpen = parent.classList.toggle('open');
                    this.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
                }
            });
        }

        navMenu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', function () {
                if (this.parentElement.classList.contains('dropdown')) return;
                navMenu.classList.remove('active');
                hamburger.classList.remove('active');
                hamburger.setAttribute('aria-expanded', 'false');
                hamburger.setAttribute('aria-label', 'باز کردن منو');
            });
        });

        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && navMenu.classList.contains('active')) {
                navMenu.classList.remove('active');
                hamburger.classList.remove('active');
                hamburger.setAttribute('aria-expanded', 'false');
                hamburger.focus();
            }
        });
    }

        /* ---------- Cart Badge ---------- */
        function initCartBadge() {
            const badges = document.querySelectorAll('[data-cart-badge]');
            if (!badges.length || !window.IkriCart) return;
    
            function syncBadges() {
                const total = window.IkriCart.getTotalCount();
                const faNum = window.IkriUtil.toFa(total);
                badges.forEach(b => { b.textContent = faNum; });
            }
    
            // اولیه
            syncBadges();
    
            // هر بار سبد تغییر کند
            window.IkriCart.subscribe(syncBadges);
        }

    function init() {
        initNav();
        initCartBadge();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();