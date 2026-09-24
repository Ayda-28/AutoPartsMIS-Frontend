/* ============================================================================
   مدیریت سبد خرید (localStorage + Pub/Sub)
   ============================================================================ */
   window.IkriCart = (function () {
    'use strict';
    const KEY = 'ikri_cart';
    const listeners = [];

    let items = {};
    try {
        const raw = localStorage.getItem(KEY);
        items = raw ? JSON.parse(raw) : {};
        if (typeof items !== 'object' || items === null) items = {};
    } catch (_) { items = {}; }

    function persist() {
        try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (_) {}
        listeners.forEach(fn => { try { fn(items); } catch (_) {} });
    }

    function subscribe(fn) {
        if (typeof fn !== 'function') return;
        listeners.push(fn);
        fn(items);
    }

    function getQty(id) { return items[id] || 0; }

    function getTotalCount() {
        return Object.values(items).reduce((s, q) => s + q, 0);
    }

    function add(id) { items[id] = (items[id] || 0) + 1; persist(); }
    function plus(id) { items[id] = (items[id] || 0) + 1; persist(); }
    function minus(id) {
        if (!items[id]) return;
        items[id] -= 1;
        if (items[id] <= 0) delete items[id];
        persist();
    }
    function remove(id) { delete items[id]; persist(); }

    function clear() {
        items = {};
        persist();
    }
    
    return { subscribe, getQty, getTotalCount, add, plus, minus, remove, clear };
})();