(function (global) {
  "use strict";

  var initialized = false;
  var reducedMotion = false;
  var prevHtmlOverflow = "";

  var STEPS = [
    {
      key: "who",
      title: "Для кого подбираем?",
      options: [
        { id: "kids", label: "Для ребёнка", desc: "Мармеладки, детский магний, кальций, омега-3" },
        { id: "women", label: "Для женщины", desc: "Женские комплексы, баланс, красота и тонус" },
        { id: "adults", label: "Для взрослых и всей семьи", desc: "Базовые витамины, минералы, энергия" },
        { id: "collagen", label: "Коллаген и красота", desc: "Коллаген в саше и комплексы для кожи и волос" }
      ]
    },
    {
      key: "goal",
      title: "Главный акцент сейчас?",
      options: [
        { id: "calm", label: "Спокойствие и магний", desc: "Поддержка нервной системы и расслабление" },
        { id: "immunity", label: "Иммунитет, D3 и витамин C", desc: "Ежедневная витаминная база" },
        { id: "energy", label: "Энергия, Омега-3 и Q10", desc: "Активность, сердце и жизненный тонус" },
        { id: "digestion", label: "Комфортное пищеварение", desc: "Ферменты, хлорофилл, лецитин, расторопша" },
        { id: "any", label: "Показать все подходящие", desc: "Без ограничения по направлению" }
      ]
    },
    {
      key: "form",
      title: "Удобный формат приёма?",
      options: [
        { id: "any", label: "Любой формат", desc: "Показать лучшие варианты из каталога" },
        { id: "caps", label: "Капсулы и таблетки", desc: "Классический и удобный формат" },
        { id: "liquid", label: "Капли и жидкий формат", desc: "Флаконы, капли, жидкие комплексы" },
        { id: "chew", label: "Мармеладки и жевательные", desc: "Вкусный формат, особенно любят дети" },
        { id: "powder", label: "Саше и порошок", desc: "Порционные саше или растворимый порошок" }
      ]
    }
  ];

  var LABELS = {
    kids: "Для ребёнка",
    women: "Для женщины",
    adults: "Для взрослых",
    collagen: "Коллаген и красота",
    calm: "Спокойствие и магний",
    immunity: "Иммунитет, D3 и C",
    energy: "Энергия, Омега-3 и Q10",
    digestion: "Пищеварение и детокс",
    any: "Любой",
    caps: "Капсулы и таблетки",
    liquid: "Капли и жидкий",
    chew: "Мармеладки и жевательные",
    powder: "Саше и порошок"
  };

  var matcherState = {
    step: 0,
    answers: { who: null, goal: null, form: null }
  };

  function textOf(p) {
    return [
      p.title || "",
      p.shortDesc || "",
      p.fullText || "",
      p.form || "",
      p.pack || "",
      (p.composition || []).join(" ")
    ].join(" ").toLowerCase();
  }

  function hasItem(arr, val) {
    return Array.isArray(arr) && arr.indexOf(val) !== -1;
  }

  function matchWho(p, who) {
    if (!who) return true;
    var txt = textOf(p);
    if (who === "kids") {
      return p.mainSection === "kids" || p.audience === "kids" || hasItem(p.categories, "kids") || hasItem(p.goals, "kids");
    }
    if (who === "women") {
      return p.audience === "women" || hasItem(p.categories, "women") || p.mainSection === "collagen" || hasItem(p.goals, "beauty");
    }
    if (who === "collagen") {
      return p.mainSection === "collagen" || txt.indexOf("коллаген") !== -1 || hasItem(p.goals, "beauty");
    }
    return p.mainSection === "adults" || p.audience === "adults" || p.audience === "family" || p.mainSection === "collagen";
  }

  function matchGoal(p, goal) {
    if (!goal || goal === "any") return true;
    var txt = textOf(p);
    if (goal === "calm") {
      return hasItem(p.goals, "calm") || hasItem(p.categories, "magnesium") || txt.indexOf("магн") !== -1 || txt.indexOf("5-htp") !== -1;
    }
    if (goal === "immunity") {
      return hasItem(p.goals, "immunity") || hasItem(p.categories, "vitamins") || txt.indexOf("d3") !== -1 || txt.indexOf("витамин c") !== -1 || txt.indexOf("цинк") !== -1;
    }
    if (goal === "energy") {
      return hasItem(p.goals, "energy") || hasItem(p.categories, "omega") || txt.indexOf("омег") !== -1 || txt.indexOf("q10") !== -1 || txt.indexOf("крил") !== -1;
    }
    if (goal === "digestion") {
      return hasItem(p.goals, "digestion") || hasItem(p.categories, "detox") || txt.indexOf("фермент") !== -1 || txt.indexOf("лецитин") !== -1 || txt.indexOf("хлорофилл") !== -1 || txt.indexOf("расторопш") !== -1 || txt.indexOf("пробиотик") !== -1 || txt.indexOf("мультибиотик") !== -1;
    }
    return true;
  }

  function matchForm(p, form) {
    if (!form || form === "any") return true;
    var f = String(p.form || "").toLowerCase();
    var txt = textOf(p);
    if (form === "caps") {
      return f === "капсулы" || f === "таблетки" || txt.indexOf("капсул") !== -1 || txt.indexOf("таблет") !== -1;
    }
    if (form === "liquid") {
      return f === "капли" || f === "жидкость" || f === "флаконы" || txt.indexOf("капл") !== -1 || txt.indexOf("жидк") !== -1 || txt.indexOf("флакон") !== -1 || txt.indexOf(" мл") !== -1;
    }
    if (form === "chew") {
      return f === "мармеладки" || txt.indexOf("мармелад") !== -1 || txt.indexOf("жевательн") !== -1;
    }
    if (form === "powder") {
      return f === "саше" || f === "порошок" || txt.indexOf("саше") !== -1 || txt.indexOf("порош") !== -1;
    }
    return true;
  }

  function computeMatches(answers) {
    var S = global.AlsuStore;
    var products = S ? S.getProducts() : [];
    var whoList = products.filter(function (p) { return matchWho(p, answers.who); });
    if (!whoList.length) whoList = products.slice();

    var goalList = whoList.filter(function (p) { return matchGoal(p, answers.goal); });
    var exactList = goalList.filter(function (p) { return matchForm(p, answers.form); });

    var note = "";
    var picked = exactList;

    if (picked.length < 2 && answers.form && answers.form !== "any" && goalList.length > picked.length) {
      picked = goalList;
      note = "Ближайшие подходящие варианты из каталога по выбранной цели (с учётом других форматов).";
    }
    if (!picked.length) {
      picked = whoList;
      note = "Показаны ближайшие подходящие варианты из выбранного раздела каталога.";
    }
    if (!picked.length) {
      picked = products.slice();
      note = "Показаны популярные позиции каталога.";
    }

    picked = picked.slice().sort(function (a, b) {
      var ca = answers.who === "collagen" && a.mainSection === "collagen" ? 1 : 0;
      var cb = answers.who === "collagen" && b.mainSection === "collagen" ? 1 : 0;
      if (cb !== ca) return cb - ca;
      var fa = matchForm(a, answers.form) ? 1 : 0;
      var fb = matchForm(b, answers.form) ? 1 : 0;
      if (fb !== fa) return fb - fa;
      var ha = a.isHit ? 1 : 0;
      var hb = b.isHit ? 1 : 0;
      if (hb !== ha) return hb - ha;
      var pa = typeof a.price === "number" ? 1 : 0;
      var pb = typeof b.price === "number" ? 1 : 0;
      if (pb !== pa) return pb - pa;
      var na = a.isNew ? 1 : 0;
      var nb = b.isNew ? 1 : 0;
      if (nb !== na) return nb - na;
      return (a.num || 0) - (b.num || 0);
    });

    return {
      items: picked,
      note: note
    };
  }

  function mountScrollProgress() {
    if (document.getElementById("wowProgress")) return;
    var wrap = document.createElement("div");
    wrap.id = "wowProgress";
    wrap.className = "wow-progress";
    wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML = '<div class="wow-progress-bar" id="wowProgressBar"></div>';
    document.body.appendChild(wrap);

    var bar = document.getElementById("wowProgressBar");
    var ticking = false;
    function update() {
      ticking = false;
      var doc = document.documentElement;
      var max = (doc.scrollHeight || 1) - (global.innerHeight || 0);
      var ratio = max > 0 ? Math.max(0, Math.min(1, (global.scrollY || doc.scrollTop || 0) / max)) : 0;
      bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
    }
    function onScroll() {
      if (!ticking) {
        ticking = true;
        global.requestAnimationFrame(update);
      }
    }
    global.addEventListener("scroll", onScroll, { passive: true });
    global.addEventListener("resize", onScroll, { passive: true });
    update();
  }

  function enhanceHeroSunbeam() {
    var hero = document.querySelector(".hero");
    if (!hero || reducedMotion) return;
    var hasFinePointer = global.matchMedia && global.matchMedia("(pointer: fine)").matches;
    if (!hasFinePointer) return;

    hero.addEventListener("pointermove", function (e) {
      var rect = hero.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      var y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
      hero.style.setProperty("--mx", x.toFixed(1) + "%");
      hero.style.setProperty("--my", y.toFixed(1) + "%");
    }, { passive: true });
  }

  function setupCardReveal() {
    var grid = document.getElementById("catalogGrid");
    if (!grid) return;

    var io = null;
    if (!reducedMotion && "IntersectionObserver" in global) {
      io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            entries[i].target.classList.add("wow-in");
            io.unobserve(entries[i].target);
          }
        }
      }, { threshold: 0.05, rootMargin: "40px 0px" });
    }

    function revealAllPending() {
      var cards = grid.querySelectorAll(".p-card.wow-reveal:not(.wow-in)");
      for (var i = 0; i < cards.length; i++) {
        cards[i].classList.add("wow-in");
      }
    }

    function scanCards() {
      var cards = grid.querySelectorAll(".p-card");
      if (!cards.length) return;
      for (var i = 0; i < cards.length; i++) {
        var c = cards[i];
        if (c.getAttribute("data-wow-seen")) continue;
        c.setAttribute("data-wow-seen", "1");
        if (reducedMotion || !io) {
          c.classList.add("wow-in");
          continue;
        }
        var rect = c.getBoundingClientRect();
        if (rect.top < (global.innerHeight || 800) * 1.05) {
          c.style.setProperty("--wow-delay", Math.min(i, 6) * 35 + "ms");
          c.classList.add("wow-reveal");
          (function (card) {
            global.requestAnimationFrame(function () {
              card.classList.add("wow-in");
            });
          })(c);
        } else {
          c.style.setProperty("--wow-delay", (i % 4) * 40 + "ms");
          c.classList.add("wow-reveal");
          io.observe(c);
        }
      }
      setTimeout(revealAllPending, 1100);
    }

    if ("MutationObserver" in global) {
      var mo = new MutationObserver(function () {
        scanCards();
      });
      mo.observe(grid, { childList: true });
    }
    scanCards();
  }

  function mountCartDock() {
    var S = global.AlsuStore;
    if (!S) return;
    if (!document.getElementById("wowCartDock")) {
      var dock = document.createElement("div");
      dock.id = "wowCartDock";
      dock.className = "wow-dock";
      dock.setAttribute("role", "region");
      dock.setAttribute("aria-label", "Корзина заказа");
      dock.innerHTML =
        '<div class="wow-dock-info">' +
          '<span class="wow-dock-badge" id="wowDockCount">0</span>' +
          '<div class="wow-dock-meta">' +
            '<small>Корзина</small>' +
            '<strong id="wowDockTotal">0 ₽</strong>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="wow-dock-btn" data-open-cart>Оформить →</button>';
      document.body.appendChild(dock);
    }

    function syncDock() {
      var dockEl = document.getElementById("wowCartDock");
      if (!dockEl) return;
      var sum = S.getCartSummary();
      var cntEl = document.getElementById("wowDockCount");
      var totEl = document.getElementById("wowDockTotal");
      if (cntEl) cntEl.textContent = sum.count;
      if (totEl) {
        totEl.textContent = sum.hasOnRequest && sum.total > 0
          ? sum.totalFormatted + " (+ по запросу)"
          : sum.totalFormatted;
      }
      var show = sum.count > 0;
      dockEl.classList.toggle("is-visible", show);
      document.body.classList.toggle("has-wow-dock", show);
    }

    S.subscribe(syncDock);
    syncDock();
  }

  function launchSpark(startRect) {
    if (reducedMotion || !startRect || (!startRect.width && !startRect.height)) return;

    var startX = startRect.left + startRect.width / 2;
    var startY = startRect.top + startRect.height / 2;

    var targetX = global.innerWidth / 2;
    var targetY = global.innerHeight - 40;

    var dock = document.getElementById("wowCartDock");
    if (dock) {
      var dRect = dock.getBoundingClientRect();
      var bottomPx = parseInt(global.getComputedStyle(dock).bottom, 10) || 14;
      if (dRect.width > 0) {
        targetX = dRect.left + 32;
        targetY = global.innerHeight - bottomPx - (dRect.height / 2 || 26);
      }
    } else {
      var headerCart = document.querySelector(".cart-gold");
      if (headerCart) {
        var hRect = headerCart.getBoundingClientRect();
        targetX = hRect.left + hRect.width / 2;
        targetY = hRect.top + hRect.height / 2;
      }
    }

    var spark = document.createElement("div");
    spark.className = "wow-spark";
    spark.style.left = startX + "px";
    spark.style.top = startY + "px";
    document.body.appendChild(spark);

    var dx = targetX - startX;
    var dy = targetY - startY;

    global.requestAnimationFrame(function () {
      global.requestAnimationFrame(function () {
        spark.style.transform = "translate3d(" + dx.toFixed(1) + "px, " + dy.toFixed(1) + "px, 0) scale(0.45)";
        spark.style.opacity = "0.18";
      });
    });

    setTimeout(function () {
      if (spark.parentNode) spark.parentNode.removeChild(spark);
      var badge = document.getElementById("wowDockCount");
      if (badge) {
        badge.classList.remove("wow-pop");
        void badge.offsetWidth;
        badge.classList.add("wow-pop");
      }
      var headerCart = document.querySelector(".cart-gold");
      if (headerCart) {
        headerCart.classList.remove("wow-pop");
        void headerCart.offsetWidth;
        headerCart.classList.add("wow-pop");
      }
    }, 580);
  }

  function setupFlyToCart() {
    document.addEventListener("click", function (e) {
      var addBtn = e.target && e.target.closest ? e.target.closest("[data-add]") : null;
      if (!addBtn) return;
      var rect = addBtn.getBoundingClientRect();
      setTimeout(function () {
        launchSpark(rect);
      }, 24);
    }, true);
  }

  function ensureMatcherOverlay() {
    var existing = document.getElementById("wowMatcherOverlay");
    if (existing) return existing;
    var ov = document.createElement("div");
    ov.id = "wowMatcherOverlay";
    ov.className = "wow-matcher-overlay";
    ov.setAttribute("aria-hidden", "true");
    ov.innerHTML = '<div class="wow-matcher-card" role="dialog" aria-modal="true" aria-labelledby="wmTitle" id="wowMatcherCard"></div>';
    document.body.appendChild(ov);

    ov.addEventListener("click", function (e) {
      if (e.target === ov) closeMatcher();
    });
    return ov;
  }

  function openProductDetailById(id) {
    closeMatcher();
    var existing = document.querySelector('[data-open="' + id.replace(/"/g, "") + '"]');
    if (existing) {
      existing.click();
      return;
    }
    var tmp = document.createElement("span");
    tmp.setAttribute("data-open", id);
    tmp.style.display = "none";
    document.body.appendChild(tmp);
    tmp.click();
    if (tmp.parentNode) tmp.parentNode.removeChild(tmp);
  }

  function resetMatcherScroll() {
    var body = document.querySelector("#wowMatcherCard .wm-body-scroll");
    if (body) body.scrollTop = 0;
  }

  function renderMatcher(preserveScroll) {
    var S = global.AlsuStore;
    var esc = S ? S.escapeHtml : function (v) { return String(v || ""); };
    var card = document.getElementById("wowMatcherCard");
    if (!card) return;
    var prevScrollEl = preserveScroll ? card.querySelector(".wm-body-scroll") : null;
    var savedScrollTop = prevScrollEl ? prevScrollEl.scrollTop : 0;

    var isResult = matcherState.step >= STEPS.length;
    var progressHtml =
      '<div class="wm-steps" aria-hidden="true">' +
        '<span class="' + (matcherState.step >= 0 ? "is-done" : "") + '"></span>' +
        '<span class="' + (matcherState.step >= 1 ? "is-done" : "") + '"></span>' +
        '<span class="' + (matcherState.step >= 2 ? "is-done" : "") + '"></span>' +
      '</div>';

    if (!isResult) {
      var st = STEPS[matcherState.step];
      var optsHtml = st.options.map(function (opt) {
        var picked = matcherState.answers[st.key] === opt.id;
        return (
          '<button type="button" class="wm-opt' + (picked ? " is-picked" : "") + '" data-wm-pick="' + esc(opt.id) + '">' +
            '<strong>' + esc(opt.label) + '</strong>' +
            '<small>' + esc(opt.desc) + '</small>' +
          '</button>'
        );
      }).join("");

      card.innerHTML =
        '<div class="wm-head-sticky">' +
          '<div class="wm-handle" aria-hidden="true"></div>' +
          '<div class="wm-top">' +
            '<div>' +
              '<span class="wm-eyebrow">Умный подбор · Шаг ' + (matcherState.step + 1) + ' из ' + STEPS.length + '</span>' +
              '<h3 class="wm-title" id="wmTitle">Подбор за 15 секунд</h3>' +
            '</div>' +
            '<button type="button" class="wm-close" id="wmCloseBtn" aria-label="Закрыть">×</button>' +
          '</div>' +
          progressHtml +
        '</div>' +
        '<div class="wm-body-scroll">' +
          '<p class="wm-question">' + esc(st.title) + '</p>' +
          '<div class="wm-options">' + optsHtml + '</div>' +
          '<div class="wm-nav">' +
            (matcherState.step > 0 ? '<button type="button" class="wm-link-btn" id="wmBackBtn">← Назад</button>' : '<span></span>') +
            '<button type="button" class="wm-link-btn" id="wmResetBtn">Сначала</button>' +
          '</div>' +
        '</div>';

      card.querySelector("#wmCloseBtn").onclick = closeMatcher;
      var backBtn = card.querySelector("#wmBackBtn");
      if (backBtn) {
        backBtn.onclick = function () {
          matcherState.step = Math.max(0, matcherState.step - 1);
          renderMatcher();
        };
      }
      card.querySelector("#wmResetBtn").onclick = resetMatcher;

      var pickBtns = card.querySelectorAll("[data-wm-pick]");
      for (var i = 0; i < pickBtns.length; i++) {
        pickBtns[i].onclick = function () {
          matcherState.answers[st.key] = this.getAttribute("data-wm-pick");
          matcherState.step += 1;
          renderMatcher();
        };
      }
      resetMatcherScroll();
      return;
    }

    var res = computeMatches(matcherState.answers);
    var items = res.items;
    var rowsHtml = items.map(function (p) {
      var qty = S ? S.getQty(p.id) : 0;
      return (
        '<div class="wm-prod">' +
          '<img src="' + esc(p.image) + '" alt="' + esc(p.title) + '" />' +
          '<div class="wm-prod-body">' +
            '<div class="wm-prod-title">' + esc(p.title) + '</div>' +
            '<div class="wm-prod-price">' + esc(p.priceLabel) + '</div>' +
          '</div>' +
          '<div class="wm-prod-btns">' +
            '<button type="button" class="wm-mini-add" data-wm-add="' + esc(p.id) + '">' + (qty > 0 ? "В корзине: " + qty : "В корзину") + '</button>' +
            '<button type="button" class="wm-mini-open" data-wm-open="' + esc(p.id) + '">Подробнее</button>' +
          '</div>' +
        '</div>'
      );
    }).join("");

    var summaryText = [
      "Здравствуйте! Прошёл подбор на сайте «Витамины для здоровья»:",
      "- Для кого: " + (LABELS[matcherState.answers.who] || "Любой"),
      "- Акцент: " + (LABELS[matcherState.answers.goal] || "Любой"),
      "- Формат: " + (LABELS[matcherState.answers.form] || "Любой"),
      "Понравившиеся позиции: " + items.slice(0, 4).map(function (p) { return p.title; }).join("; ") + ".",
      "Подскажите, пожалуйста, что лучше выбрать и что есть в наличии?"
    ].join("\n");

    var waUrl = S ? S.getGeneralWhatsAppUrl(summaryText) : "https://wa.me/79375280789";
    var tgUrl = S ? S.getGeneralTelegramUrl(summaryText) : "https://t.me/+79375280789";

    card.innerHTML =
      '<div class="wm-head-sticky">' +
        '<div class="wm-handle" aria-hidden="true"></div>' +
        '<div class="wm-top">' +
          '<div>' +
            '<span class="wm-eyebrow">Готовая подборка</span>' +
            '<h3 class="wm-title" id="wmTitle">Подобранные варианты (' + items.length + ')</h3>' +
          '</div>' +
          '<button type="button" class="wm-close" id="wmCloseBtn" aria-label="Закрыть">×</button>' +
        '</div>' +
        progressHtml +
      '</div>' +
      '<div class="wm-body-scroll">' +
        (res.note ? '<p class="wm-note">' + esc(res.note) + '</p>' : "") +
        '<div class="wm-results">' + rowsHtml + '</div>' +
        '<div class="wm-res-actions">' +
          '<a class="btn-wa" href="' + esc(waUrl) + '" target="_blank" rel="noopener">Уточнить подборку в WhatsApp</a>' +
          '<a class="btn-tg" href="' + esc(tgUrl) + '" target="_blank" rel="noopener">Уточнить подборку в Telegram</a>' +
          '<button type="button" class="btn-outline" id="wmAddAllBtn">Добавить всю подборку в корзину</button>' +
          '<button type="button" class="btn-outline" id="wmCloseBottomBtn">Закрыть подбор</button>' +
          '<button type="button" class="wm-link-btn" id="wmRestartBtn" style="text-align:center;">Пройти подбор заново</button>' +
        '</div>' +
        '<p class="wm-disclaimer">Подборка сформирована по составу и формату из каталога.</p>' +
      '</div>';

    card.querySelector("#wmCloseBtn").onclick = closeMatcher;
    card.querySelector("#wmCloseBottomBtn").onclick = closeMatcher;
    card.querySelector("#wmRestartBtn").onclick = resetMatcher;
    card.querySelector("#wmAddAllBtn").onclick = function () {
      if (!S) return;
      for (var k = 0; k < items.length; k++) {
        S.add(items[k].id);
      }
      renderMatcher(true);
    };

    var addBtns = card.querySelectorAll("[data-wm-add]");
    for (var j = 0; j < addBtns.length; j++) {
      addBtns[j].onclick = function () {
        if (!S) return;
        S.add(this.getAttribute("data-wm-add"));
        renderMatcher(true);
      };
    }

    var openBtns = card.querySelectorAll("[data-wm-open]");
    for (var m = 0; m < openBtns.length; m++) {
      openBtns[m].onclick = function () {
        openProductDetailById(this.getAttribute("data-wm-open"));
      };
    }

    if (preserveScroll) {
      var nextScrollEl = card.querySelector(".wm-body-scroll");
      if (nextScrollEl) nextScrollEl.scrollTop = savedScrollTop;
    } else {
      resetMatcherScroll();
    }
  }

  function resetMatcher() {
    matcherState.step = 0;
    matcherState.answers = { who: null, goal: null, form: null };
    renderMatcher();
  }

  function openMatcher() {
    var ov = ensureMatcherOverlay();
    if (!ov.classList.contains("is-open")) {
      prevHtmlOverflow = document.documentElement.style.overflow || "";
      document.documentElement.style.overflow = "hidden";
    }
    ov.classList.add("is-open");
    ov.setAttribute("aria-hidden", "false");
    renderMatcher();
  }

  function closeMatcher() {
    var ov = document.getElementById("wowMatcherOverlay");
    if (!ov || !ov.classList.contains("is-open")) return;
    ov.classList.remove("is-open");
    ov.setAttribute("aria-hidden", "true");
    document.documentElement.style.overflow = prevHtmlOverflow;
  }

  function setupGlobalEvents() {
    function syncModalOpenClass() {
      var anyOpen = Boolean(document.querySelector(".g-overlay.is-open, .wow-matcher-overlay.is-open"));
      document.body.classList.toggle("wow-modal-open", anyOpen);
    }

    if ("MutationObserver" in global) {
      var modalMo = new MutationObserver(syncModalOpenClass);
      modalMo.observe(document.body, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["class"]
      });
    }
    syncModalOpenClass();

    document.body.addEventListener("click", function (e) {
      var trigger = e.target && e.target.closest ? e.target.closest("[data-open-matcher]") : null;
      if (trigger) {
        e.preventDefault();
        resetMatcher();
        openMatcher();
      }
      setTimeout(syncModalOpenClass, 0);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      closeMatcher();
      var overlays = document.querySelectorAll(".g-overlay.is-open");
      for (var i = 0; i < overlays.length; i++) {
        overlays[i].classList.remove("is-open");
      }
      syncModalOpenClass();
    });
  }

  function init() {
    if (initialized) return;
    initialized = true;
    reducedMotion = Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);

    mountScrollProgress();
    enhanceHeroSunbeam();
    setupCardReveal();
    mountCartDock();
    setupFlyToCart();
    setupGlobalEvents();
  }

  global.AlsuWow2026 = {
    init: init,
    openMatcher: openMatcher
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
