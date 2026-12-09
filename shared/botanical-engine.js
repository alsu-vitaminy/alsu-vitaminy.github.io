(function (global) {
  "use strict";

  function trackGoal(goalName, params) {
    try {
      if (typeof global.ym === "function") {
        global.ym(114921646, "reachGoal", goalName, params || {});
      }
    } catch (error) {
      // Analytics must not interrupt catalog actions.
    }
  }

  var SECTION_META = {
    all: {
      id: "all",
      label: "Весь каталог",
      short: "Все",
      desc: "Все витамины и БАДы Алсу с описанием и ценами",
      img: "assets/products/universe-womens-multivitamin.jpg"
    },
    kids: {
      id: "kids",
      label: "Детские витамины",
      short: "Детские",
      desc: "Жевательные мармеладки, детский магний, кальций, омега-3 и B-комплекс",
      img: "assets/products/zoo-friends-multi-gummies.jpg"
    },
    adults: {
      id: "adults",
      label: "Витамины для взрослых",
      short: "Для взрослых",
      desc: "Магний, витамин D3 и C, омега-3, женские комплексы и расторопша",
      img: "assets/products/universe-magnesium-5in1.jpg"
    },
    collagen: {
      id: "collagen",
      label: "Коллагены",
      short: "Коллагены",
      desc: "Коллаген в индивидуальных саше",
      img: "assets/products/universe-collagen-30-sachets.jpg"
    }
  };

  var SUB_TAGS = [
    { id: "all", label: "Все направления" },
    { id: "women", label: "Для женщин" },
    { id: "magnesium", label: "Магний и минералы" },
    { id: "vitamins", label: "D3, C и базовые" },
    { id: "omega", label: "Омега-3 и Q10" },
    { id: "detox", label: "ЖКТ и детокс" }
  ];

  function mountBackToTop() {
    if (document.getElementById("backToTopBtn")) return;

    function scrollToTop() {
      var prefersReducedMotion = Boolean(
        window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
      );
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
      trackGoal("back_to_top");
    }

    var button = document.createElement("button");
    button.type = "button";
    button.className = "back-to-top";
    button.id = "backToTopBtn";
    button.setAttribute("aria-label", "Наверх");
    button.textContent = "↑ Наверх";
    document.body.appendChild(button);

    var footerLegal = document.querySelector("footer .f-legal");
    if (footerLegal && !document.getElementById("footerBackToTopBtn")) {
      var footerBtn = document.createElement("button");
      footerBtn.type = "button";
      footerBtn.className = "f-legal-link f-top-link";
      footerBtn.id = "footerBackToTopBtn";
      footerBtn.setAttribute("aria-label", "Наверх");
      footerBtn.textContent = "↑ Наверх";
      footerBtn.addEventListener("click", scrollToTop);
      footerLegal.appendChild(footerBtn);
    }

    var footerEl = document.querySelector("footer");
    function updateVisibility() {
      var footerInView = footerEl ? footerEl.getBoundingClientRect().top < window.innerHeight : false;
      button.classList.toggle("is-visible", window.scrollY > 420 && !footerInView);
    }

    window.addEventListener("scroll", updateVisibility, { passive: true });
    window.addEventListener("resize", updateVisibility, { passive: true });
    button.addEventListener("click", scrollToTop);
    updateVisibility();
  }

  function initGreenCatalog(config) {
    var cfg = config || {};
    if (global.AlsuSwitcher && cfg.id) {
      global.AlsuSwitcher.mount(cfg.id);
    }

    var S = global.AlsuStore;
    var esc = S.escapeHtml;
    var catalog = S.getCatalog();
    var info = catalog.storeInfo || {};
    var products = catalog.products || [];

    var state = {
      mainSection: "all",
      category: "all",
      query: "",
      sort: "popular",
      onlyHits: false,
      view: cfg.defaultView || "grid"
    };

    var $secTabs = document.getElementById("sectionTabs");
    var $secCards = document.getElementById("sectionCards");
    var $secSelect = document.getElementById("sectionSelect");
    var $subTags = document.getElementById("subTags");
    var $stories = document.getElementById("storiesRail");
    var $search = document.getElementById("searchInput");
    var $sort = document.getElementById("sortSelect");
    var $grid = document.getElementById("catalogGrid");
    var $heading = document.getElementById("catalogHeading");
    var $countLabel = document.getElementById("catalogCount");
    var $cartCountEls = document.querySelectorAll("[data-cart-count]");
    var $cartSumEls = document.querySelectorAll("[data-cart-sum]");
    var $toast = document.getElementById("toast");
    var toastTimer = null;

    function toast(msg) {
      if (!$toast) return;
      $toast.textContent = msg;
      $toast.classList.add("is-show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        $toast.classList.remove("is-show");
      }, 2400);
    }

    function countSection(secId) {
      if (secId === "all") return products.length;
      return products.filter(function (p) { return p.mainSection === secId; }).length;
    }

    function renderSectionControls() {
      var order = ["all", "kids", "adults", "collagen"];

      if ($secSelect) {
        $secSelect.innerHTML = order.map(function (id) {
          var m = SECTION_META[id];
          return '<option value="' + id + '">' + esc(m.label) + ' (' + countSection(id) + ')</option>';
        }).join("");
        $secSelect.value = state.mainSection;
      }

      if ($secTabs) {
        $secTabs.innerHTML = order.map(function (id) {
          var m = SECTION_META[id];
          var isAct = !state.onlyHits && state.mainSection === id;
          return '<button type="button" class="sec-tab' + (isAct ? " is-active" : "") + '" data-sec="' + id + '">' +
            esc(m.label) + ' <span class="tab-cnt">' + countSection(id) + '</span>' +
          '</button>';
        }).join("");
      }

      if ($secCards) {
        var cardsOrder = ["kids", "adults", "collagen"];
        $secCards.innerHTML = cardsOrder.map(function (id) {
          var m = SECTION_META[id];
          var isAct = !state.onlyHits && state.mainSection === id;
          return '<button type="button" class="sec-card' + (isAct ? " is-active" : "") + '" data-sec="' + id + '">' +
            '<div class="sec-card-top">' +
              '<span class="sec-card-title">' + esc(m.label) + '</span>' +
              '<span class="sec-card-badge">' + countSection(id) + ' поз.</span>' +
            '</div>' +
            '<span class="sec-card-desc">' + esc(m.desc) + '</span>' +
          '</button>';
        }).join("");
      }

      if ($stories) {
        var storyItems = [
          { id: "all", label: "Весь каталог", img: SECTION_META.all.img },
          { id: "kids", label: "Детские", img: SECTION_META.kids.img },
          { id: "adults", label: "Взрослым", img: SECTION_META.adults.img },
          { id: "collagen", label: "Коллагены", img: SECTION_META.collagen.img },
          { id: "hits", label: "Хиты Алсу", img: "assets/products/shiffa-home-omega3-100.jpg" }
        ];
        $stories.innerHTML = storyItems.map(function (st) {
          var active = (st.id === "hits" && state.onlyHits) || (!state.onlyHits && state.mainSection === st.id);
          return '<button type="button" class="story-btn' + (active ? " is-active" : "") + '" data-story="' + st.id + '">' +
            '<span class="story-ring"><img src="' + esc(st.img) + '" alt="' + esc(st.label) + '" /></span>' +
            '<span class="story-lbl">' + esc(st.label) + '</span>' +
          '</button>';
        }).join("");
      }

      if ($subTags) {
        var showSub = state.mainSection === "adults" || state.mainSection === "all";
        $subTags.style.display = showSub ? "" : "none";
        $subTags.innerHTML = SUB_TAGS.map(function (t) {
          return '<button type="button" class="sub-chip' + (state.category === t.id ? " is-active" : "") + '" data-sub="' + t.id + '">' +
            esc(t.label) +
          '</button>';
        }).join("");
      }
    }

    function renderGrid() {
      var list = S.filterProducts(products, {
        mainSection: state.onlyHits ? "all" : state.mainSection,
        category: (state.mainSection === "adults" || state.mainSection === "all") ? state.category : "all",
        query: state.query,
        sort: state.sort,
        onlyHits: state.onlyHits
      });

      if ($heading) {
        $heading.textContent = state.onlyHits
          ? "Популярные хиты Алсу"
          : (SECTION_META[state.mainSection] ? SECTION_META[state.mainSection].label : "Каталог");
      }
      if ($countLabel) {
        $countLabel.textContent = "Показано: " + list.length + " из " + products.length;
      }

      if ($grid && cfg.supportsViewToggle) {
        $grid.classList.toggle("is-list", state.view === "list");
      }

      if (!list.length) {
        $grid.innerHTML =
          '<div class="empty-card">' +
            '<h3>По этому запросу ничего не найдено</h3>' +
            '<p>Попробуйте сбросить поиск или напишите Алсу в WhatsApp — многие витамины доступны под заказ.</p>' +
            '<div class="empty-actions">' +
              '<button type="button" class="btn-outline" id="emptyResetBtn">Показать весь каталог</button>' +
              '<a class="btn-wa" href="' + esc(S.getGeneralWhatsAppUrl("Здравствуйте, Алсу! Ищу витамины, подскажите наличие.")) + '" target="_blank" rel="noopener">Спросить в WhatsApp</a>' +
            '</div>' +
          '</div>';
        var er = document.getElementById("emptyResetBtn");
        if (er) er.onclick = resetAll;
        return;
      }

      var cardsHtml = list.map(function (p) {
        var qty = S.getQty(p.id);
        var waUrl = S.getProductWhatsAppUrl(p);
        var cartCtrl = qty > 0
          ? '<div class="qty-pill"><button type="button" data-dec="' + esc(p.id) + '" aria-label="Уменьшить">-</button><span>' + qty + '</span><button type="button" data-add="' + esc(p.id) + '" aria-label="Добавить">+</button></div>'
          : '<button type="button" class="btn-cart-add" data-add="' + esc(p.id) + '">В корзину</button>';

        return (
          '<article class="p-card">' +
            '<div class="p-media" data-open="' + esc(p.id) + '">' +
              '<img src="' + esc(p.image) + '" alt="' + esc(p.title) + '" loading="lazy" />' +
            '</div>' +
            '<div class="p-body">' +
              '<h3 class="p-title" data-open="' + esc(p.id) + '">' + esc(p.title) + '</h3>' +
              '<p class="p-desc">' + esc(p.shortDesc) + '</p>' +
              '<div class="p-price-row">' +
                '<div class="p-price' + (p.price == null ? " is-req" : "") + '">' + esc(p.priceLabel) + '</div>' +
                '<button type="button" class="p-more-link" data-open="' + esc(p.id) + '">Описание →</button>' +
              '</div>' +
              '<div class="p-actions">' +
                '<a class="btn-wa-sm" href="' + esc(waUrl) + '" target="_blank" rel="noopener">WhatsApp</a>' +
                cartCtrl +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }).join("");

      $grid.innerHTML = cardsHtml;
    }

    function ensureModals() {
      if (document.getElementById("greenDetailOverlay")) return;
      var wrap = document.createElement("div");
      wrap.innerHTML =
        '<div class="g-overlay" id="greenDetailOverlay" aria-hidden="true">' +
          '<div class="g-modal" role="dialog" aria-modal="true" id="greenDetailBox"></div>' +
        '</div>' +
        '<div class="g-overlay" id="greenCartOverlay" aria-hidden="true">' +
          '<div class="g-modal" role="dialog" aria-modal="true" id="greenCartBox"></div>' +
        '</div>' +
        '<div class="g-overlay" id="greenLegalOverlay" aria-hidden="true">' +
          '<div class="g-modal" id="greenLegalBox" role="dialog" aria-modal="true" aria-labelledby="greenLegalTitle"></div>' +
        '</div>';
      document.body.appendChild(wrap);
    }

    var legalContent = {
      terms: {
        title: "Условия заказа",
        items: [
          '<strong>Как заказать:</strong> выберите товары в каталоге, добавьте в корзину или напишите сразу в WhatsApp / Telegram либо позвоните <a href="tel:+79375280789">+7 937 528-07-89</a>.',
          "<strong>Наличие, оплата и доставка:</strong> всё согласуем лично в переписке или по телефону.",
          "<strong>Важно:</strong> цены и описания носят справочный характер и не являются публичной офертой."
        ]
      },
      privacy: {
        title: "Политика конфиденциальности",
        text: "Сайт работает как витрина каталога и не запрашивает ваши личные данные. Для улучшения каталога используется обезличенная статистика посещений (файлы cookie) - при желании их можно отключить в настройках браузера."
      }
    };
    var legalTrigger;

    function openLegal(kind) {
      if (kind !== "terms" && kind !== "privacy") return;
      ensureModals();
      legalTrigger = document.activeElement;
      var content = legalContent[kind];
      var box = document.getElementById("greenLegalBox");
      box.innerHTML =
        '<div class="gm-head">' +
          '<h3 class="gm-title" id="greenLegalTitle">' + content.title + '</h3>' +
          '<button type="button" class="gm-close" data-close="greenLegalOverlay" aria-label="Закрыть">×</button>' +
        '</div>' +
        (content.items
          ? '<ul class="gm-legal-list"><li>' + content.items.join("</li><li>") + '</li></ul>'
          : '<p class="gm-legal-text">' + content.text + '</p>') +
        '<button type="button" class="btn-outline" data-close="greenLegalOverlay">Понятно</button>';
      var overlay = document.getElementById("greenLegalOverlay");
      overlay.classList.add("is-open");
      overlay.setAttribute("aria-hidden", "false");
      box.scrollTop = 0;
      box.querySelector(".gm-close").focus({ preventScroll: true });
    }

    var SELLER_MODE_KEY = "alsu_seller_share_v1";
    var sellerMode = false;

    function loadSellerMode() {
      try {
        sellerMode = global.localStorage.getItem(SELLER_MODE_KEY) === "1";
      } catch (error) {
        sellerMode = false;
      }
    }

    function setSellerMode(enabled, notify) {
      sellerMode = Boolean(enabled);
      try {
        if (sellerMode) {
          global.localStorage.setItem(SELLER_MODE_KEY, "1");
        } else {
          global.localStorage.removeItem(SELLER_MODE_KEY);
        }
      } catch (error) {
        // Keep in-memory state when browser storage is unavailable.
      }
      if (notify) {
        toast(sellerMode
          ? "Режим Алсу включён: в карточках доступна кнопка «Поделиться»"
          : "Режим Алсу выключен");
      }
    }

    function checkSellerModeFromUrl(notify) {
      var action = null;
      var nextSearch = String(global.location.search || "");
      var nextHash = String(global.location.hash || "");
      if (/^#alsu$/i.test(nextHash)) {
        action = "on";
        nextHash = "";
      } else if (/^#alsu-off$/i.test(nextHash)) {
        action = "off";
        nextHash = "";
      }
      try {
        if (global.URLSearchParams && nextSearch) {
          var params = new global.URLSearchParams(nextSearch);
          var qVal = params.get("alsu");
          if (qVal === "1" || qVal === "true") {
            action = "on";
            params.delete("alsu");
            var qsOn = params.toString();
            nextSearch = qsOn ? "?" + qsOn : "";
          } else if (qVal === "0" || qVal === "false") {
            action = "off";
            params.delete("alsu");
            var qsOff = params.toString();
            nextSearch = qsOff ? "?" + qsOff : "";
          }
        }
      } catch (error) {
        // Ignore query parsing errors.
      }
      if (!action) return false;
      setSellerMode(action === "on", notify);
      try {
        if (global.history && global.history.replaceState) {
          global.history.replaceState(null, "", (global.location.pathname || "/") + nextSearch + nextHash);
        }
      } catch (error) {
        // Ignore history restrictions in sandboxed/file contexts.
      }
      return true;
    }

    function buildProductShareUrl(product) {
      var id = product && product.id ? String(product.id) : "";
      var hash = id ? "#item=" + encodeURIComponent(id) : "";
      try {
        var loc = global.location;
        if (loc && loc.origin && loc.origin !== "null" && /^https?:/i.test(loc.protocol || "")) {
          return loc.origin + (loc.pathname || "/") + hash;
        }
      } catch (error) {
        // Fallback to public GitHub Pages URL below.
      }
      return "https://alsu-vitaminy.github.io/" + hash;
    }

    function getItemIdFromUrl() {
      var raw = "";
      try {
        var h = String(global.location.hash || "");
        var match = h.match(/^#item=(.+)$/i);
        if (match && match[1]) {
          raw = decodeURIComponent(match[1]);
        } else if (global.URLSearchParams && global.location.search) {
          var q = new global.URLSearchParams(global.location.search).get("item");
          if (q) raw = q;
        }
      } catch (error) {
        raw = "";
      }
      if (!raw) return null;
      return S.getProductById(raw) ? raw : null;
    }

    function setItemHashInUrl(id) {
      try {
        if (!id || !global.history || !global.history.replaceState) return;
        var nextHash = "#item=" + encodeURIComponent(id);
        if (global.location.hash !== nextHash) {
          global.history.replaceState(null, "", (global.location.pathname || "/") + (global.location.search || "") + nextHash);
        }
      } catch (error) {
        // Ignore history restrictions in sandboxed/file contexts.
      }
    }

    function clearItemHashInUrl() {
      try {
        if (!global.history || !global.history.replaceState) return;
        if (/^#item=/i.test(String(global.location.hash || ""))) {
          global.history.replaceState(null, "", (global.location.pathname || "/") + (global.location.search || ""));
        }
      } catch (error) {
        // Ignore history restrictions in sandboxed/file contexts.
      }
    }

    function copyProductLink(url) {
      S.copyOrPrompt(url, {
        title: "Ссылка на товар",
        hint: "Скопируйте прямую ссылку на этот товар и отправьте клиенту:",
        onCopied: function () {
          toast("Ссылка на товар скопирована");
        }
      });
    }

    function shareProduct(product) {
      if (!product) return;
      var url = buildProductShareUrl(product);
      var shareText = product.title + (product.priceLabel ? " — " + product.priceLabel : "");
      trackGoal("share_product", { id: product.id, title: product.title });
      if (global.navigator && typeof global.navigator.share === "function") {
        try {
          var promise = global.navigator.share({
            title: product.title,
            text: shareText,
            url: url
          });
          if (promise && typeof promise.catch === "function") {
            promise.catch(function (err) {
              if (err && err.name === "AbortError") return;
              copyProductLink(url);
            });
          }
          return;
        } catch (error) {
          if (error && error.name === "AbortError") return;
        }
      }
      copyProductLink(url);
    }

    function closeOverlay(overlay) {
      overlay.classList.remove("is-open");
      overlay.setAttribute("aria-hidden", "true");
      if (overlay.id === "greenDetailOverlay") {
        clearItemHashInUrl();
      }
      if (overlay.id === "greenLegalOverlay" && legalTrigger) {
        var trigger = legalTrigger;
        legalTrigger = null;
        global.requestAnimationFrame(function () {
          trigger.focus({ preventScroll: true });
        });
      }
    }

    var SHARE_ICON_SVG =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<circle cx="18" cy="5" r="3"></circle>' +
        '<circle cx="6" cy="12" r="3"></circle>' +
        '<circle cx="18" cy="19" r="3"></circle>' +
        '<line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>' +
        '<line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>' +
      '</svg>';

    function openDetail(id, refreshing, opts) {
      ensureModals();
      var p = S.getProductById(id);
      if (!p) return;
      if (!refreshing) trackGoal("open_product", { id: p.id, title: p.title });
      if (sellerMode && (!opts || !opts.skipHashUpdate)) {
        setItemHashInUrl(p.id);
      }
      var qty = S.getQty(p.id);
      var waUrl = S.getProductWhatsAppUrl(p);
      var box = document.getElementById("greenDetailBox");
      var shareHeadHtml = sellerMode
        ? '<button type="button" class="gm-share-btn" id="gmShareHeadBtn" aria-label="Поделиться ссылкой на товар">' +
            SHARE_ICON_SVG + '<span>Поделиться</span>' +
          '</button>'
        : "";
      var shareActionHtml = sellerMode
        ? '<button type="button" class="btn-outline btn-share" id="gmShareBtn">' + SHARE_ICON_SVG + '<span>Поделиться ссылкой на товар</span></button>'
        : "";
      box.innerHTML =
        '<div class="gm-head">' +
          shareHeadHtml +
          '<button type="button" class="gm-close" data-close="greenDetailOverlay" aria-label="Закрыть">×</button>' +
        '</div>' +
        '<img class="gm-img" src="' + esc(p.image) + '" alt="' + esc(p.title) + '" />' +
        '<h3 class="gm-title">' + esc(p.title) + '</h3>' +
        '<div class="gm-price-line"><strong>' + esc(p.priceLabel) + '</strong></div>' +
        '<div class="gm-text">' + esc(p.fullText) + '</div>' +
        '<div class="gm-actions">' +
          '<a class="btn-wa" href="' + esc(waUrl) + '" target="_blank" rel="noopener">Заказать в WhatsApp</a>' +
          '<a class="btn-tg" href="' + esc(S.getProductTelegramUrl(p)) + '" target="_blank" rel="noopener">Заказать в Telegram</a>' +
          '<button type="button" class="btn-cart-add" id="gmAddBtn">' + (qty ? 'В корзине: ' + qty + ' шт. (+ ещё 1)' : '+ Добавить в корзину') + '</button>' +
          shareActionHtml +
          '<a class="btn-outline" href="' + esc(info.phoneHref || "tel:+79375280789") + '">Позвонить ' + esc(info.phoneDisplay || "+7 937 528-07-89") + '</a>' +
        '</div>';

      document.getElementById("gmAddBtn").onclick = function () {
        S.add(p.id);
        trackGoal("add_to_cart", { id: p.id });
        toast("Добавлено в корзину: " + p.title);
        openDetail(p.id, true, { skipHashUpdate: true });
      };
      if (sellerMode) {
        var handleShare = function () { shareProduct(p); };
        var headShareBtn = document.getElementById("gmShareHeadBtn");
        var bodyShareBtn = document.getElementById("gmShareBtn");
        if (headShareBtn) headShareBtn.onclick = handleShare;
        if (bodyShareBtn) bodyShareBtn.onclick = handleShare;
      }
      var detailOverlay = document.getElementById("greenDetailOverlay");
      detailOverlay.classList.add("is-open");
      detailOverlay.setAttribute("aria-hidden", "false");
    }

    function openCart() {
      ensureModals();
      if (!document.getElementById("greenCartOverlay").classList.contains("is-open")) {
        trackGoal("open_cart");
      }
      var sum = S.getCartSummary();
      var box = document.getElementById("greenCartBox");
      if (!sum.items.length) {
        box.innerHTML =
          '<div class="gm-head"><h3 class="gm-title" style="margin:0;">Корзина</h3><button type="button" class="gm-close" data-close="greenCartOverlay">×</button></div>' +
          '<p style="color:var(--ink-soft);line-height:1.55;">Добавьте нужные витамины из каталога, или сразу напишите Алсу — помогу с выбором и подскажу наличие.</p>' +
          '<div class="gm-actions">' +
            '<a class="btn-wa" href="' + esc(S.getGeneralWhatsAppUrl()) + '" target="_blank" rel="noopener">Написать в WhatsApp</a>' +
            '<a class="btn-tg" href="' + esc(S.getGeneralTelegramUrl()) + '" target="_blank" rel="noopener">Написать в Telegram</a>' +
            '<a class="btn-outline" href="' + esc(info.phoneHref || "tel:+79375280789") + '">Позвонить ' + esc(info.phoneDisplay || "+7 937 528-07-89") + '</a>' +
          '</div>';
        document.getElementById("greenCartOverlay").classList.add("is-open");
        return;
      }

      var rows = sum.items.map(function (it) {
        var p = it.product;
        return '<div class="gm-cart-row">' +
          '<img src="' + esc(p.image) + '" alt="' + esc(p.title) + '" />' +
          '<div class="gm-cart-info"><b>' + esc(p.title) + '</b><span>' + esc(p.priceLabel) + '</span></div>' +
          '<div class="qty-pill"><button type="button" data-dec="' + esc(p.id) + '">-</button><span>' + it.qty + '</span><button type="button" data-add="' + esc(p.id) + '">+</button></div>' +
        '</div>';
      }).join("");

      var totalText = sum.hasOnRequest && sum.total > 0
        ? sum.totalFormatted + " (+ по запросу)"
        : sum.totalFormatted;

      var txt = S.buildOrderText(sum.items);

      box.innerHTML =
        '<div class="gm-head"><h3 class="gm-title" style="margin:0;">Корзина (' + sum.count + ')</h3><button type="button" class="gm-close" data-close="greenCartOverlay">×</button></div>' +
        '<div class="gm-cart-list">' + rows + '</div>' +
        '<div class="gm-total"><span>Итого:</span><strong>' + esc(totalText) + '</strong></div>' +
        '<div class="gm-actions">' +
          '<a class="btn-wa" href="' + esc(S.getWhatsAppOrderUrl(txt)) + '" target="_blank" rel="noopener">Отправить заказ в WhatsApp</a>' +
          '<a class="btn-tg" href="' + esc(S.getTelegramOrderUrl(txt)) + '" target="_blank" rel="noopener">Отправить заказ в Telegram</a>' +
          '<button type="button" class="btn-outline" id="gmClearBtn">Очистить корзину</button>' +
        '</div>';

      document.getElementById("gmClearBtn").onclick = function () {
        S.clear();
        openCart();
      };
      document.getElementById("greenCartOverlay").classList.add("is-open");
    }

    function resetAll() {
      state.mainSection = "all";
      state.category = "all";
      state.query = "";
      state.onlyHits = false;
      state.sort = "popular";
      if ($search) $search.value = "";
      if ($sort) $sort.value = "popular";
      if ($secSelect) $secSelect.value = "all";
      renderSectionControls();
      renderGrid();
    }

    function updateCartBadges() {
      var sum = S.getCartSummary();
      Array.prototype.forEach.call($cartCountEls, function (el) { el.textContent = sum.count; });
      Array.prototype.forEach.call($cartSumEls, function (el) {
        el.textContent = sum.count > 0 ? sum.totalFormatted : "0 ₽";
      });
    }

    // Event bindings
    if ($search) {
      $search.addEventListener("input", function () {
        state.query = $search.value;
        renderGrid();
      });
    }
    if ($sort) {
      $sort.addEventListener("change", function () {
        state.sort = $sort.value;
        renderGrid();
      });
    }
    if ($secSelect) {
      $secSelect.addEventListener("change", function () {
        state.mainSection = $secSelect.value;
        state.onlyHits = false;
        state.category = "all";
        renderSectionControls();
        renderGrid();
      });
    }

    var vGridBtn = document.getElementById("viewGridBtn");
    var vListBtn = document.getElementById("viewListBtn");
    if (vGridBtn && vListBtn) {
      vGridBtn.addEventListener("click", function () {
        state.view = "grid";
        vGridBtn.classList.add("is-active");
        vListBtn.classList.remove("is-active");
        renderGrid();
      });
      vListBtn.addEventListener("click", function () {
        state.view = "list";
        vListBtn.classList.add("is-active");
        vGridBtn.classList.remove("is-active");
        renderGrid();
      });
    }

    var cookieAccepted = false;
    try {
      cookieAccepted = global.localStorage.getItem("alsu_cookie_ok_v1") !== null;
    } catch (error) {
      // The notice remains usable when browser storage is unavailable.
    }
    if (!cookieAccepted) {
      document.body.insertAdjacentHTML("beforeend",
        '<div class="cookie-bar" id="cookieNotice" role="region" aria-label="Уведомление о файлах cookie">' +
          '<span>Сайт использует файлы cookie и Яндекс.Метрику, чтобы понимать, какие разделы и товары интересны покупателям.</span>' +
          '<div class="cookie-bar-actions">' +
            '<button type="button" class="cookie-bar-details" data-open-legal="privacy">Подробнее</button>' +
            '<button type="button" class="cookie-bar-accept">Понятно</button>' +
          '</div>' +
        '</div>');
      var cookieNotice = document.getElementById("cookieNotice");
      function syncCookieOffset() {
        if (!cookieNotice || !cookieNotice.isConnected) return;
        var h = Math.ceil(cookieNotice.getBoundingClientRect().height);
        if (h > 0) {
          document.documentElement.style.setProperty("--cookie-bar-h", h + "px");
        }
      }
      document.body.classList.add("has-cookie-bar");
      syncCookieOffset();
      global.addEventListener("resize", syncCookieOffset, { passive: true });
      cookieNotice.querySelector(".cookie-bar-accept").addEventListener("click", function () {
        cookieNotice.remove();
        document.body.classList.remove("has-cookie-bar");
        document.documentElement.style.removeProperty("--cookie-bar-h");
        global.removeEventListener("resize", syncCookieOffset);
        try {
          global.localStorage.setItem("alsu_cookie_ok_v1", "1");
        } catch (error) {
          // Dismissal still works for the current page.
        }
      });
    }

    document.body.addEventListener("click", function (e) {
      if (e.target.closest('a[href^="https://wa.me/"]')) trackGoal("click_whatsapp");
      if (e.target.closest('a[href^="https://t.me/"]')) trackGoal("click_telegram");
      if (e.target.closest('a[href^="tel:"]')) trackGoal("click_phone");
      if (e.target.closest("[data-open-matcher]")) trackGoal("open_matcher");
      var secBtn = e.target.closest("[data-sec]");
      if (secBtn) {
        state.mainSection = secBtn.getAttribute("data-sec");
        state.onlyHits = false;
        state.category = "all";
        renderSectionControls();
        renderGrid();
        if (secBtn.classList.contains("sec-card")) {
          var catEl = document.getElementById("catalog");
          if (catEl) catEl.scrollIntoView({ behavior: "smooth" });
        }
        return;
      }
      var stBtn = e.target.closest("[data-story]");
      if (stBtn) {
        var sid = stBtn.getAttribute("data-story");
        if (sid === "hits") {
          state.onlyHits = true;
          state.mainSection = "all";
        } else {
          state.onlyHits = false;
          state.mainSection = sid;
        }
        state.category = "all";
        renderSectionControls();
        renderGrid();
        return;
      }
      var subBtn = e.target.closest("[data-sub]");
      if (subBtn) {
        state.category = subBtn.getAttribute("data-sub");
        renderSectionControls();
        renderGrid();
        return;
      }
      var addEl = e.target.closest("[data-add]");
      if (addEl) {
        var id = addEl.getAttribute("data-add");
        S.add(id);
        trackGoal("add_to_cart", { id: id });
        toast("Добавлено в корзину");
        return;
      }
      var decEl = e.target.closest("[data-dec]");
      if (decEl) {
        S.dec(decEl.getAttribute("data-dec"));
        return;
      }
      var openEl = e.target.closest("[data-open]");
      if (openEl) {
        openDetail(openEl.getAttribute("data-open"));
        return;
      }
      var cartBtn = e.target.closest("[data-open-cart]");
      if (cartBtn) {
        openCart();
        return;
      }
      var legalBtn = e.target.closest("[data-open-legal]");
      if (legalBtn) {
        openLegal(legalBtn.getAttribute("data-open-legal"));
        return;
      }
      var cl = e.target.closest("[data-close]");
      if (cl) {
        var target = document.getElementById(cl.getAttribute("data-close"));
        if (target) closeOverlay(target);
        return;
      }
      if (e.target.classList.contains("g-overlay")) {
        closeOverlay(e.target);
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        document.querySelectorAll(".g-overlay.is-open").forEach(closeOverlay);
        return;
      }
      if (e.key === "Tab") {
        var openOverlays = document.querySelectorAll(".g-overlay.is-open");
        if (!openOverlays.length) return;
        var activeOverlay = openOverlays[openOverlays.length - 1];
        var focusables = Array.prototype.slice.call(
          activeOverlay.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
        );
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !activeOverlay.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !activeOverlay.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    S.subscribe(function () {
      updateCartBadges();
      renderGrid();
      var co = document.getElementById("greenCartOverlay");
      if (co && co.classList.contains("is-open")) openCart();
    });

    renderSectionControls();
    renderGrid();
    updateCartBadges();
    mountBackToTop();

    function syncProductFromUrl() {
      checkSellerModeFromUrl(true);
      var linkedId = getItemIdFromUrl();
      if (linkedId) {
        openDetail(linkedId, false, { skipHashUpdate: true });
      } else {
        var detailOverlay = document.getElementById("greenDetailOverlay");
        if (detailOverlay && detailOverlay.classList.contains("is-open")) {
          closeOverlay(detailOverlay);
        }
      }
    }

    loadSellerMode();
    checkSellerModeFromUrl(true);
    var initialItemId = getItemIdFromUrl();
    if (initialItemId) {
      openDetail(initialItemId, false, { skipHashUpdate: true });
    }
    global.addEventListener("hashchange", syncProductFromUrl);
  }

  global.AlsuBotanical = {
    init: initGreenCatalog
  };
})(window);
