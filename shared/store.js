(function (global) {
  "use strict";

  var CART_KEY = "alsu_catalog_cart_v1";
  var FAV_KEY = "alsu_catalog_fav_v1";
  var listeners = [];

  function safeRead(key, fallback) {
    try {
      var raw = global.localStorage && global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeWrite(key, val) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(key, JSON.stringify(val));
      }
    } catch (e) {
      // ignore storage quota / privacy mode errors
    }
  }

  var state = {
    cart: safeRead(CART_KEY, {}),
    favs: safeRead(FAV_KEY, [])
  };

  function notify() {
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i](state);
      } catch (e) {
        // isolate subscriber errors
      }
    }
  }

  function getCatalog() {
    return global.ALSU_CATALOG || { storeInfo: {}, products: [] };
  }

  function getProducts() {
    var cat = getCatalog();
    return Array.isArray(cat.products) ? cat.products : [];
  }

  function getStoreInfo() {
    var cat = getCatalog();
    return cat.storeInfo || {};
  }

  function getProductById(id) {
    var list = getProducts();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function formatPrice(price) {
    if (price === null || price === undefined || isNaN(Number(price))) {
      return "По запросу";
    }
    return Number(price).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₽";
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getCart() {
    return Object.assign({}, state.cart);
  }

  function getQty(id) {
    return Number(state.cart[id] || 0);
  }

  function setQty(id, qty) {
    var next = Math.max(0, Math.min(99, parseInt(qty, 10) || 0));
    if (next <= 0) {
      delete state.cart[id];
    } else {
      state.cart[id] = next;
    }
    safeWrite(CART_KEY, state.cart);
    notify();
  }

  function add(id) {
    setQty(id, getQty(id) + 1);
  }

  function dec(id) {
    setQty(id, getQty(id) - 1);
  }

  function remove(id) {
    setQty(id, 0);
  }

  function clear() {
    state.cart = {};
    safeWrite(CART_KEY, state.cart);
    notify();
  }

  function getCartItems() {
    var items = [];
    var products = getProducts();
    for (var i = 0; i < products.length; i++) {
      var p = products[i];
      var q = getQty(p.id);
      if (q > 0) {
        items.push({ product: p, qty: q });
      }
    }
    return items;
  }

  function getCartSummary() {
    var items = getCartItems();
    var count = 0;
    var total = 0;
    var hasOnRequest = false;
    for (var i = 0; i < items.length; i++) {
      count += items[i].qty;
      if (typeof items[i].product.price === "number") {
        total += items[i].product.price * items[i].qty;
      } else {
        hasOnRequest = true;
      }
    }
    return {
      count: count,
      total: total,
      totalFormatted: total > 0 ? formatPrice(total) : (hasOnRequest ? "По запросу" : "0 ₽"),
      hasOnRequest: hasOnRequest,
      items: items
    };
  }

  function getFavs() {
    return state.favs.slice();
  }

  function isFav(id) {
    return state.favs.indexOf(id) !== -1;
  }

  function toggleFav(id) {
    var idx = state.favs.indexOf(id);
    if (idx === -1) {
      state.favs.push(id);
    } else {
      state.favs.splice(idx, 1);
    }
    safeWrite(FAV_KEY, state.favs);
    notify();
    return idx === -1;
  }

  function filterProducts(products, opts) {
    var o = opts || {};
    var q = (o.query || "").trim().toLowerCase();
    var list = products.filter(function (p) {
      if (o.category && o.category !== "all" && p.categories.indexOf(o.category) === -1) {
        return false;
      }
      if (o.goal && o.goal !== "all" && p.goals.indexOf(o.goal) === -1) {
        return false;
      }
      if (o.form && o.form !== "all" && p.form !== o.form) {
        return false;
      }
      if (o.country && o.country !== "all" && p.country !== o.country) {
        return false;
      }
      if (o.brand && o.brand !== "all" && p.brand !== o.brand) {
        return false;
      }
      if (o.audience && o.audience !== "all" && p.audience !== o.audience) {
        return false;
      }
      if (o.mainSection && o.mainSection !== "all" && p.mainSection !== o.mainSection) {
        return false;
      }
      if (o.onlyHits && !p.isHit) {
        return false;
      }
      if (o.onlyNew && !p.isNew) {
        return false;
      }
      if (o.onlyFavs && !isFav(p.id)) {
        return false;
      }
      if (q) {
        var hay = [
          p.title,
          p.brand,
          p.country,
          p.pack,
          p.form,
          p.shortDesc,
          p.fullText,
          (p.composition || []).join(" ")
        ].join(" ").toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var sort = o.sort || "popular";
    list.sort(function (a, b) {
      if (sort === "price_asc") {
        var pa = typeof a.price === "number" ? a.price : 999999;
        var pb = typeof b.price === "number" ? b.price : 999999;
        return pa - pb || a.num - b.num;
      }
      if (sort === "price_desc") {
        var da = typeof a.price === "number" ? a.price : -1;
        var db = typeof b.price === "number" ? b.price : -1;
        return db - da || a.num - b.num;
      }
      if (sort === "new") {
        return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) || b.num - a.num;
      }
      if (sort === "name") {
        return a.title.localeCompare(b.title, "ru");
      }
      // popular default: hits first, then priced items, then num
      var ha = a.isHit ? 1 : 0;
      var hb = b.isHit ? 1 : 0;
      if (hb !== ha) return hb - ha;
      var hasPa = typeof a.price === "number" ? 1 : 0;
      var hasPb = typeof b.price === "number" ? 1 : 0;
      if (hasPb !== hasPa) return hasPb - hasPa;
      return a.num - b.num;
    });

    return list;
  }

  function getUniqueValues(field) {
    var list = getProducts();
    var map = {};
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var val = list[i][field];
      if (val && !map[val]) {
        map[val] = true;
        out.push(val);
      }
    }
    return out;
  }

  function buildOrderText(items, comment) {
    var list = items || getCartItems();
    var lines = ["Здравствуйте, Алсу! Хочу уточнить наличие и оформить заказ:"];
    var total = 0;
    var hasOnRequest = false;
    for (var i = 0; i < list.length; i++) {
      var p = list[i].product;
      var q = list[i].qty;
      var pricePart = typeof p.price === "number"
        ? formatPrice(p.price * q)
        : "цена по запросу";
      if (typeof p.price === "number") {
        total += p.price * q;
      } else {
        hasOnRequest = true;
      }
      lines.push((i + 1) + ". " + p.title + " (" + p.brand + ", " + p.pack + ") - " + q + " шт. - " + pricePart);
    }
    if (list.length > 0) {
      if (total > 0 && hasOnRequest) {
        lines.push("Предварительная сумма: " + formatPrice(total) + " (+ позиции по запросу)");
      } else if (total > 0) {
        lines.push("Итого: " + formatPrice(total));
      } else {
        lines.push("Сумма: по запросу");
      }
    }
    if (comment && comment.trim()) {
      lines.push("Комментарий: " + comment.trim());
    }
    return lines.join("\n");
  }

  function getWhatsAppOrderUrl(text) {
    var info = getStoreInfo();
    var phone = info.phoneRaw || "79375280789";
    return "https://wa.me/" + phone + "?text=" + encodeURIComponent(text || buildOrderText());
  }

  function whatsappLink(text) {
    var info = getStoreInfo();
    var phone = info.phoneRaw || "79375280789";
    return "https://wa.me/" + phone + "?text=" + encodeURIComponent(text);
  }

  function getProductWhatsAppUrl(product) {
    var p = product || {};
    return whatsappLink(
      "Здравствуйте, Алсу! Подскажите наличие и как заказать: " +
      (p.title || "") + " (" + (p.brand || "") + ", " + (p.pack || "") + ") - " +
      (p.priceLabel || formatPrice(p.price)) + "."
    );
  }

  function getGeneralWhatsAppUrl(text) {
    return whatsappLink(text || "Здравствуйте, Алсу! Хочу задать вопрос по витаминам из каталога.");
  }

  function getTelegramUrl() {
    var info = getStoreInfo();
    return info.telegramUrl || "https://t.me/+79375280789";
  }

  function telegramLink(text) {
    return getTelegramUrl() + "?text=" + encodeURIComponent(text);
  }

  function getTelegramOrderUrl(text) {
    return telegramLink(text || buildOrderText());
  }

  function getProductTelegramUrl(product) {
    var p = product || {};
    return telegramLink(
      "Здравствуйте, Алсу! Подскажите наличие и как заказать: " +
      (p.title || "") + " (" + (p.brand || "") + ", " + (p.pack || "") + ") - " +
      (p.priceLabel || formatPrice(p.price)) + "."
    );
  }

  function getGeneralTelegramUrl(text) {
    return telegramLink(text || "Здравствуйте, Алсу! Хочу задать вопрос по витаминам из каталога.");
  }

  function getMaxUrl() {
    var info = getStoreInfo();
    return String(info.maxUrl || "").trim() || "https://max.ru/";
  }

  function hasPersonalMaxUrl() {
    var info = getStoreInfo();
    return Boolean(String(info.maxUrl || "").trim());
  }

  function copyText(text) {
    if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
      return global.navigator.clipboard.writeText(text).then(function () {
        return true;
      }).catch(function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      var ta = global.document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      global.document.body.appendChild(ta);
      ta.select();
      var ok = global.document.execCommand("copy");
      global.document.body.removeChild(ta);
      return !!ok;
    } catch (e) {
      return false;
    }
  }

  function ensureManualDialog() {
    var existing = global.document.getElementById("alsuManualCopyOverlay");
    if (existing) return existing;

    var style = global.document.createElement("style");
    style.textContent = [
      "#alsuManualCopyOverlay{position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,.58);display:none;place-items:center;padding:16px;font-family:system-ui,-apple-system,Segoe UI,sans-serif;}",
      "#alsuManualCopyOverlay.is-open{display:grid;}",
      "#alsuManualCopyOverlay .amc-card{width:min(520px,100%);background:#fff;color:#111827;border-radius:18px;padding:20px;box-shadow:0 24px 60px rgba(0,0,0,.28);}",
      "#alsuManualCopyOverlay .amc-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:8px;}",
      "#alsuManualCopyOverlay .amc-title{font-size:16px;font-weight:800;margin:0;}",
      "#alsuManualCopyOverlay .amc-x{width:32px;height:32px;border-radius:50%;border:1px solid #d1d5db;background:#f9fafb;cursor:pointer;font-size:18px;color:#111827;}",
      "#alsuManualCopyOverlay .amc-hint{font-size:13px;color:#4b5563;margin:0 0 10px;line-height:1.45;}",
      "#alsuManualCopyOverlay .amc-ta{width:100%;min-height:130px;padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;line-height:1.45;color:#111827;background:#f8fafc;resize:vertical;}",
      "#alsuManualCopyOverlay .amc-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;}",
      "#alsuManualCopyOverlay .amc-btn{padding:10px 14px;border-radius:10px;border:1px solid #111827;background:#111827;color:#fff;font-size:13px;font-weight:700;cursor:pointer;text-decoration:none;}",
      "#alsuManualCopyOverlay .amc-btn-sec{background:#fff;color:#111827;border-color:#d1d5db;}"
    ].join("");
    global.document.head.appendChild(style);

    var ov = global.document.createElement("div");
    ov.id = "alsuManualCopyOverlay";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.innerHTML =
      '<div class="amc-card">' +
        '<div class="amc-head">' +
          '<h3 class="amc-title" id="amcTitle">Скопируйте текст вручную</h3>' +
          '<button type="button" class="amc-x" id="amcClose" aria-label="Закрыть">×</button>' +
        '</div>' +
        '<p class="amc-hint" id="amcHint"></p>' +
        '<textarea class="amc-ta" id="amcTa" readonly></textarea>' +
        '<div class="amc-actions">' +
          '<button type="button" class="amc-btn" id="amcSelect">Выделить всё</button>' +
          '<a class="amc-btn" id="amcLink" target="_blank" rel="noopener" style="display:none;background:#229ED9;border-color:#229ED9;">Открыть мессенджер</a>' +
          '<button type="button" class="amc-btn amc-btn-sec" id="amcDone">Закрыть</button>' +
        '</div>' +
      '</div>';
    global.document.body.appendChild(ov);

    function close() { ov.classList.remove("is-open"); }
    ov.querySelector("#amcClose").onclick = close;
    ov.querySelector("#amcDone").onclick = close;
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    ov.querySelector("#amcSelect").onclick = function () {
      var ta = ov.querySelector("#amcTa");
      ta.focus();
      ta.select();
    };
    return ov;
  }

  function showManualCopyDialog(text, opts) {
    var o = opts || {};
    var ov = ensureManualDialog();
    ov.querySelector("#amcTitle").textContent = o.title || "Автокопирование недоступно";
    ov.querySelector("#amcHint").textContent = o.hint || "Браузер запретил доступ к буферу обмена. Выделите и скопируйте текст ниже вручную (Ctrl+C или долгое нажатие):";
    var ta = ov.querySelector("#amcTa");
    ta.value = text;
    var link = ov.querySelector("#amcLink");
    if (o.openUrl) {
      link.href = o.openUrl;
      link.textContent = o.openLabel || "Открыть Telegram";
      link.style.display = "inline-block";
    } else {
      link.style.display = "none";
    }
    ov.classList.add("is-open");
    setTimeout(function () { ta.focus(); ta.select(); }, 30);
  }

  function copyOrPrompt(text, opts) {
    var o = opts || {};
    return copyText(text).then(function (ok) {
      if (ok) {
        if (typeof o.onCopied === "function") o.onCopied();
        if (o.openUrl) {
          global.open(o.openUrl, "_blank", "noopener");
        }
        return true;
      }
      showManualCopyDialog(text, o);
      if (typeof o.onManual === "function") o.onManual();
      return false;
    });
  }

  function subscribe(fn) {
    if (typeof fn === "function") {
      listeners.push(fn);
    }
    return function unsubscribe() {
      var idx = listeners.indexOf(fn);
      if (idx !== -1) listeners.splice(idx, 1);
    };
  }

  global.AlsuStore = {
    getCatalog: getCatalog,
    getProducts: getProducts,
    getStoreInfo: getStoreInfo,
    getProductById: getProductById,
    formatPrice: formatPrice,
    escapeHtml: escapeHtml,
    getCart: getCart,
    getQty: getQty,
    setQty: setQty,
    add: add,
    dec: dec,
    remove: remove,
    clear: clear,
    getCartItems: getCartItems,
    getCartSummary: getCartSummary,
    getFavs: getFavs,
    isFav: isFav,
    toggleFav: toggleFav,
    filterProducts: filterProducts,
    getUniqueValues: getUniqueValues,
    buildOrderText: buildOrderText,
    getWhatsAppOrderUrl: getWhatsAppOrderUrl,
    getProductWhatsAppUrl: getProductWhatsAppUrl,
    getGeneralWhatsAppUrl: getGeneralWhatsAppUrl,
    getTelegramUrl: getTelegramUrl,
    getTelegramOrderUrl: getTelegramOrderUrl,
    getProductTelegramUrl: getProductTelegramUrl,
    getGeneralTelegramUrl: getGeneralTelegramUrl,
    getMaxUrl: getMaxUrl,
    hasPersonalMaxUrl: hasPersonalMaxUrl,
    copyText: copyText,
    copyOrPrompt: copyOrPrompt,
    showManualCopyDialog: showManualCopyDialog,
    subscribe: subscribe
  };
})(window);
