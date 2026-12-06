(function (global) {
  "use strict";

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
      desc: "Магний, витамин D3 и C, омега-3, женские комплексы, железо и детокс",
      img: "assets/products/universe-magnesium-5in1.jpg"
    },
    collagen: {
      id: "collagen",
      label: "Коллагены",
      short: "Коллагены",
      desc: "Порционный коллаген в саше в наличии и другие варианты под заказ",
      img: "assets/products/universe-collagen-30-sachets.jpg"
    }
  };

  var SUB_TAGS = [
    { id: "all", label: "Все направления" },
    { id: "women", label: "Для женщин" },
    { id: "magnesium", label: "Магний и минералы" },
    { id: "vitamins", label: "D3, C и базовые" },
    { id: "omega", label: "Омега-3 и Q10" },
    { id: "detox", label: "ЖКТ и хлорофилл" }
  ];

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
        var secBadge = p.mainSection === "kids"
          ? "Детские"
          : (p.mainSection === "collagen" ? "Коллаген" : (p.badge || p.country));

        var cartCtrl = qty > 0
          ? '<div class="qty-pill"><button type="button" data-dec="' + esc(p.id) + '" aria-label="Уменьшить">-</button><span>' + qty + '</span><button type="button" data-add="' + esc(p.id) + '" aria-label="Добавить">+</button></div>'
          : '<button type="button" class="btn-cart-add" data-add="' + esc(p.id) + '">+ В заказ</button>';

        return (
          '<article class="p-card">' +
            '<div class="p-media" data-open="' + esc(p.id) + '">' +
              '<img src="' + esc(p.image) + '" alt="' + esc(p.title) + '" loading="lazy" />' +
              '<span class="p-badge">' + esc(secBadge) + '</span>' +
            '</div>' +
            '<div class="p-body">' +
              '<div class="p-meta">' + esc(p.brand) + ' · ' + esc(p.pack) + '</div>' +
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

      // Extra helpful card inside Collagen section so customers can request other collagens too
      if (state.mainSection === "collagen" && !state.query) {
        cardsHtml +=
          '<article class="p-card p-card-order">' +
            '<div class="p-body" style="justify-content:center;text-align:center;padding:28px 20px;">' +
              '<div class="p-meta" style="margin-bottom:8px;">Под заказ у Алсу</div>' +
              '<h3 class="p-title" style="cursor:default;margin-bottom:10px;">Другие виды коллагена</h3>' +
              '<p class="p-desc" style="flex:0;">Морской, говяжий, в порошке, капсулах или жидкий коллаген — напишите Алсу в WhatsApp, подскажу варианты и актуальные цены.</p>' +
              '<a class="btn-wa" style="margin-top:10px;" href="' + esc(S.getGeneralWhatsAppUrl("Здравствуйте, Алсу! Подскажите, какие ещё виды коллагена есть в наличии или под заказ?")) + '" target="_blank" rel="noopener">Спросить в WhatsApp</a>' +
            '</div>' +
          '</article>';
      }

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
        '</div>';
      document.body.appendChild(wrap);
    }

    function openDetail(id) {
      ensureModals();
      var p = S.getProductById(id);
      if (!p) return;
      var qty = S.getQty(p.id);
      var waUrl = S.getProductWhatsAppUrl(p);
      var box = document.getElementById("greenDetailBox");
      box.innerHTML =
        '<div class="gm-head">' +
          '<span class="gm-kicker">' + esc(p.brand) + ' · ' + esc(p.country) + '</span>' +
          '<button type="button" class="gm-close" data-close="greenDetailOverlay" aria-label="Закрыть">×</button>' +
        '</div>' +
        '<img class="gm-img" src="' + esc(p.image) + '" alt="' + esc(p.title) + '" />' +
        '<h3 class="gm-title">' + esc(p.title) + '</h3>' +
        '<div class="gm-price-line"><strong>' + esc(p.priceLabel) + '</strong><span>' + esc(p.pack) + ' · ' + esc(p.form) + '</span></div>' +
        '<div class="gm-sec-label">Состав и особенности с этикетки</div>' +
        '<ul class="gm-list">' + p.composition.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join("") + '</ul>' +
        '<div class="gm-text">' + esc(p.fullText) + '</div>' +
        '<div class="gm-actions">' +
          '<a class="btn-wa" href="' + esc(waUrl) + '" target="_blank" rel="noopener">Заказать в WhatsApp</a>' +
          '<a class="btn-tg" href="' + esc(S.getProductTelegramUrl(p)) + '" target="_blank" rel="noopener">Заказать в Telegram</a>' +
          '<button type="button" class="btn-max" id="gmMaxProdBtn">Заказать в MAX</button>' +
          '<button type="button" class="btn-cart-add" id="gmAddBtn">' + (qty ? 'В корзине: ' + qty + ' шт. (+ ещё 1)' : '+ Добавить в корзину') + '</button>' +
          '<a class="btn-outline" href="' + esc(info.phoneHref || "tel:+79375280789") + '">Позвонить ' + esc(info.phoneDisplay || "+7 937 528-07-89") + '</a>' +
        '</div>';

      var prodText =
        "Здравствуйте, Алсу! Подскажите наличие и как заказать: " +
        p.title + " (" + p.brand + ", " + p.pack + ") - " + p.priceLabel + ".";

      document.getElementById("gmMaxProdBtn").onclick = function () {
        S.copyOrPrompt(prodText, {
          title: "Заказ для MAX",
          hint: "Текст заказа скопируйте вручную и отправьте Алсу в MAX (+7 937 528-07-89):",
          openUrl: S.getMaxUrl(),
          openLabel: "Открыть MAX",
          onCopied: function () { toast("Текст по товару скопирован! Откройте MAX и отправьте на +7 937 528-07-89"); }
        });
      };
      document.getElementById("gmAddBtn").onclick = function () {
        S.add(p.id);
        toast("Добавлено в корзину: " + p.title);
        openDetail(p.id);
      };
      document.getElementById("greenDetailOverlay").classList.add("is-open");
    }

    function openCart() {
      ensureModals();
      var sum = S.getCartSummary();
      var box = document.getElementById("greenCartBox");
      if (!sum.items.length) {
        box.innerHTML =
          '<div class="gm-head"><h3 class="gm-title" style="margin:0;">Ваш заказ</h3><button type="button" class="gm-close" data-close="greenCartOverlay">×</button></div>' +
          '<p style="color:var(--ink-soft);line-height:1.55;">Добавьте нужные витамины из каталога, или сразу напишите Алсу — помогу с выбором и подскажу наличие.</p>' +
          '<div class="gm-actions">' +
            '<a class="btn-wa" href="' + esc(S.getGeneralWhatsAppUrl()) + '" target="_blank" rel="noopener">Написать в WhatsApp</a>' +
            '<a class="btn-tg" href="' + esc(S.getGeneralTelegramUrl()) + '" target="_blank" rel="noopener">Написать в Telegram</a>' +
            '<button type="button" class="btn-max" data-open-max>Написать в MAX</button>' +
            '<a class="btn-outline" href="' + esc(info.phoneHref || "tel:+79375280789") + '">Позвонить ' + esc(info.phoneDisplay || "+7 937 528-07-89") + '</a>' +
          '</div>';
        document.getElementById("greenCartOverlay").classList.add("is-open");
        return;
      }

      var rows = sum.items.map(function (it) {
        var p = it.product;
        return '<div class="gm-cart-row">' +
          '<img src="' + esc(p.image) + '" alt="' + esc(p.title) + '" />' +
          '<div class="gm-cart-info"><b>' + esc(p.title) + '</b><span>' + esc(p.pack) + ' · ' + esc(p.priceLabel) + '</span></div>' +
          '<div class="qty-pill"><button type="button" data-dec="' + esc(p.id) + '">-</button><span>' + it.qty + '</span><button type="button" data-add="' + esc(p.id) + '">+</button></div>' +
        '</div>';
      }).join("");

      var totalText = sum.hasOnRequest && sum.total > 0
        ? sum.totalFormatted + " (+ по запросу)"
        : sum.totalFormatted;

      var txt = S.buildOrderText(sum.items);

      box.innerHTML =
        '<div class="gm-head"><h3 class="gm-title" style="margin:0;">Ваш заказ (' + sum.count + ')</h3><button type="button" class="gm-close" data-close="greenCartOverlay">×</button></div>' +
        '<div class="gm-cart-list">' + rows + '</div>' +
        '<div class="gm-total"><span>Итого:</span><strong>' + esc(totalText) + '</strong></div>' +
        '<div class="gm-actions">' +
          '<a class="btn-wa" href="' + esc(S.getWhatsAppOrderUrl(txt)) + '" target="_blank" rel="noopener">Отправить заказ в WhatsApp</a>' +
          '<a class="btn-tg" href="' + esc(S.getTelegramOrderUrl(txt)) + '" target="_blank" rel="noopener">Отправить заказ в Telegram</a>' +
          '<button type="button" class="btn-max" id="gmMaxBtn">Отправить заказ в MAX</button>' +
          '<button type="button" class="btn-outline" id="gmClearBtn">Очистить корзину</button>' +
        '</div>';

      document.getElementById("gmMaxBtn").onclick = function () {
        S.copyOrPrompt(txt, {
          title: "Заказ для MAX",
          hint: "Автокопирование недоступно. Скопируйте список ниже и отправьте Алсу в MAX (+7 937 528-07-89):",
          openUrl: S.getMaxUrl(),
          openLabel: "Открыть MAX",
          onCopied: function () { toast("Заказ скопирован! Вставьте его в чат Алсу в MAX (+7 937 528-07-89)"); }
        });
      };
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

    document.body.addEventListener("click", function (e) {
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
        S.add(addEl.getAttribute("data-add"));
        toast("Добавлено в заказ");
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
      var maxOpen = e.target.closest("[data-open-max]");
      if (maxOpen) {
        S.copyOrPrompt("Здравствуйте, Алсу! Хочу задать вопрос по витаминам из каталога.", {
          title: "Написать в MAX (+7 937 528-07-89)",
          hint: "Скопируйте текст или номер +7 937 528-07-89 и откройте MAX:",
          openUrl: S.getMaxUrl(),
          openLabel: "Открыть MAX",
          onCopied: function () { toast("Текст скопирован! Откройте чат с +7 937 528-07-89 в MAX"); }
        });
        return;
      }
      var maxCopy = e.target.closest("[data-copy-max]");
      if (maxCopy) {
        S.copyOrPrompt("+7 937 528-07-89", {
          title: "Номер Алсу для MAX",
          hint: "Скопируйте номер телефона для сообщения в MAX:",
          openUrl: S.getMaxUrl(),
          openLabel: "Открыть MAX",
          onCopied: function () { toast("Номер +7 937 528-07-89 скопирован для MAX"); }
        });
        return;
      }
      var cl = e.target.closest("[data-close]");
      if (cl) {
        var target = document.getElementById(cl.getAttribute("data-close"));
        if (target) target.classList.remove("is-open");
        return;
      }
      if (e.target.classList.contains("g-overlay")) {
        e.target.classList.remove("is-open");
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
  }

  global.AlsuBotanical = {
    init: initGreenCatalog
  };
})(window);
