(function (global) {
  "use strict";

  var GREEN_CONCEPTS = [
    { id: "g1", file: "g1-spring-garden.html", label: "1 · Весенний сад", full: "1. Весенний сад (светлый зелёный с цветами)" },
    { id: "g2", file: "g2-sage-herbarium.html", label: "2 · Гербарий", full: "2. Шалфейный гербарий (нежная классика)" },
    { id: "g3", file: "g3-emerald-bloom.html", label: "3 · Изумрудный", full: "3. Изумрудный цветущий сад" },
    { id: "g4", file: "g4-fresh-meadow.html", label: "4 · Для телефона", full: "4. Луговая свежесть (Mobile-First)" },
    { id: "g5", file: "g5-olive-botanica.html", label: "5 · Олива", full: "5. Оливковая роща (натуральный эко)" },
    { id: "g6", file: "g6-watercolor-flora.html", label: "6 · Акварель", full: "6. Акварельная флора со Stories" }
  ];

  var CLASSIC_CONCEPTS = [
    { id: "v1", file: "v1-nordic-clinical.html", label: "1 · Nordic", full: "1. Скандинавская чистота" },
    { id: "v2", file: "v2-warm-botanical.html", label: "2 · Botanical", full: "2. Тёплая ботаника" },
    { id: "v3", file: "v3-soft-editorial.html", label: "3 · Stories", full: "3. Женский бутик" },
    { id: "v4", file: "v4-guided-wellness.html", label: "4 · Подбор", full: "4. Умный подбор" },
    { id: "v5", file: "v5-messenger-app.html", label: "5 · App", full: "5. Мобильный магазин" },
    { id: "v6", file: "v6-apothecary-luxury.html", label: "6 · Luxury", full: "6. Восточный премиум" }
  ];

  function mountSwitcher(activeId) {
    if (global.self !== global.top) {
      return;
    }
    var list = String(activeId || "").indexOf("g") === 0 ? GREEN_CONCEPTS : CLASSIC_CONCEPTS;

    var style = document.createElement("style");
    style.textContent = [
      ".alsu-demo-bar{position:sticky;top:0;z-index:9990;background:#132A1E;color:#f0fdf4;font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:12px;border-bottom:1px solid rgba(255,255,255,.14);}",
      ".alsu-demo-bar-inner{max-width:1280px;margin:0 auto;padding:7px 12px;display:flex;align-items:center;gap:6px;overflow-x:auto;scrollbar-width:none;}",
      ".alsu-demo-bar-inner::-webkit-scrollbar{display:none;}",
      ".alsu-demo-home{display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:999px;background:rgba(255,255,255,.16);color:#fff;text-decoration:none;font-weight:700;white-space:nowrap;}",
      ".alsu-demo-home:hover{background:rgba(255,255,255,.26);}",
      ".alsu-demo-sep{width:1px;height:16px;background:rgba(255,255,255,.22);flex:0 0 auto;}",
      ".alsu-demo-link{padding:5px 10px;border-radius:999px;color:#d1fae5;text-decoration:none;white-space:nowrap;transition:background .15s,color .15s;}",
      ".alsu-demo-link:hover{background:rgba(255,255,255,.12);color:#fff;}",
      ".alsu-demo-link.is-active{background:#fff;color:#132A1E;font-weight:700;}",
      ".alsu-demo-hide{margin-left:auto;background:none;border:0;color:#a7f3d0;cursor:pointer;font-size:12px;padding:4px 8px;white-space:nowrap;}",
      ".alsu-demo-hide:hover{color:#fff;}"
    ].join("");
    document.head.appendChild(style);

    var bar = document.createElement("div");
    bar.className = "alsu-demo-bar";
    bar.setAttribute("role", "navigation");
    bar.setAttribute("aria-label", "Переключение 6 дизайн-вариантов");

    var inner = document.createElement("div");
    inner.className = "alsu-demo-bar-inner";

    var home = document.createElement("a");
    home.className = "alsu-demo-home";
    home.href = "index.html";
    home.textContent = "← Все 6 вариантов";
    inner.appendChild(home);

    var sep = document.createElement("span");
    sep.className = "alsu-demo-sep";
    inner.appendChild(sep);

    list.forEach(function (c) {
      var a = document.createElement("a");
      a.className = "alsu-demo-link" + (c.id === activeId ? " is-active" : "");
      a.href = c.file;
      a.title = c.full;
      a.textContent = c.label;
      inner.appendChild(a);
    });

    var hideBtn = document.createElement("button");
    hideBtn.type = "button";
    hideBtn.className = "alsu-demo-hide";
    hideBtn.textContent = "×";
    hideBtn.title = "Скрыть верхнюю панель";
    hideBtn.addEventListener("click", function () {
      bar.remove();
    });
    inner.appendChild(hideBtn);

    bar.appendChild(inner);
    if (document.body.firstChild) {
      document.body.insertBefore(bar, document.body.firstChild);
    } else {
      document.body.appendChild(bar);
    }
  }

  global.AlsuSwitcher = {
    greenConcepts: GREEN_CONCEPTS,
    classicConcepts: CLASSIC_CONCEPTS,
    concepts: GREEN_CONCEPTS,
    mount: mountSwitcher
  };
})(window);
