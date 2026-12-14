/* memories.js — معرض الذكريات + عارض بتكبير (عجلة / قرص / نقر مزدوج / سحب) */
(function () {
  var grid = document.getElementById("mem-grid"), empty = document.getElementById("mem-empty");
  var totalEl = document.getElementById("mem-total"), totalN = document.getElementById("mem-total-n");
  var items = [], all = [], cur = "", filters = document.getElementById("mem-filters");
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  function paint(list) {
    items = list || [];
    if (!items.length) { grid.innerHTML = ""; empty.hidden = false; totalEl.hidden = true; return; }
    empty.hidden = true; totalEl.hidden = false; totalN.textContent = items.length + " صورة";
    grid.innerHTML = items.map(function (it, i) {
      var ratio = it.w && it.h ? ' style="aspect-ratio:' + it.w + "/" + it.h + '"' : "";
      return '<button type="button" class="mem-item" data-i="' + i + '" aria-label="' + esc(it.caption || "تكبير الصورة") + '">' +
        '<img src="' + esc(it.thumb) + '" alt="' + esc(it.caption || "صورة تذكارية") + '"' + ratio + ' loading="' + (i < 8 ? "eager" : "lazy") + '" decoding="async" onload="this.classList.add(\'in\')">' +
        (it.caption ? '<span class="mem-cap">' + esc(it.caption) + "</span>" : "") + "</button>";
    }).join("");
  }

  function apply() {
    paint(cur ? all.filter(function (x) { return (x.caption || "").trim() === cur; }) : all);
  }
  function render(list) {
    all = list || [];
    var map = {}; all.forEach(function (x) { var c = (x.caption || "").trim(); if (c) map[c] = (map[c] || 0) + 1; });
    var keys = Object.keys(map).sort(function (a, b) { return map[b] - map[a]; }).slice(0, 10);
    if (cur && !map[cur]) cur = "";
    if (keys.length < 2) { filters.hidden = true; filters.innerHTML = ""; cur = ""; }
    else {
      filters.hidden = false;
      filters.innerHTML = '<button type="button" role="tab" class="mem-chip' + (cur ? "" : " on") + '" data-c="">الكل<em>' + all.length + "</em></button>" +
        keys.map(function (k) { return '<button type="button" role="tab" class="mem-chip' + (cur === k ? " on" : "") + '" data-c="' + esc(k) + '">' + esc(k) + "<em>" + map[k] + "</em></button>"; }).join("");
    }
    apply();
  }
  filters.addEventListener("click", function (e) {
    var b = e.target.closest(".mem-chip"); if (!b) return;
    cur = b.getAttribute("data-c") || "";
    filters.querySelectorAll(".mem-chip").forEach(function (c) { var on = (c.getAttribute("data-c") || "") === cur; c.classList.toggle("on", on); c.setAttribute("aria-selected", on); });
    apply();
  });
  grid.addEventListener("click", function (e) {
    var b = e.target.closest(".mem-item");
    if (b) openViewer(+b.getAttribute("data-i"));
  });

  /* ---------- العارض ---------- */
  function openViewer(start) {
    var idx = start, scale = 1, minS = 1, maxS = 6, tx = 0, ty = 0, nw = 0, nh = 0;
    var v = document.createElement("div");
    v.className = "mv"; v.setAttribute("role", "dialog"); v.setAttribute("aria-modal", "true"); v.setAttribute("aria-label", "عارض الصور");
    v.innerHTML =
      '<div class="mv-bar"><div class="mv-cap"></div><div class="mv-btns">' +
      '<button type="button" class="mv-btn" data-a="out" aria-label="تصغير"><i class="fas fa-magnifying-glass-minus"></i></button>' +
      '<span class="mv-count"></span>' +
      '<button type="button" class="mv-btn" data-a="in" aria-label="تكبير"><i class="fas fa-magnifying-glass-plus"></i></button>' +
      '<button type="button" class="mv-btn" data-a="close" aria-label="إغلاق"><i class="fas fa-xmark"></i></button></div></div>' +
      '<div class="mv-stage"><div class="mv-load"></div><img class="mv-img" alt="" draggable="false">' +
      '<button type="button" class="mv-btn mv-nav mv-prev" data-a="prev" aria-label="السابقة"><i class="fas fa-chevron-right"></i></button>' +
      '<button type="button" class="mv-btn mv-nav mv-next" data-a="next" aria-label="التالية"><i class="fas fa-chevron-left"></i></button></div>';
    document.body.appendChild(v);
    var prevOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    var stage = v.querySelector(".mv-stage"), img = v.querySelector(".mv-img"), load = v.querySelector(".mv-load"), cap = v.querySelector(".mv-cap"), cnt = v.querySelector(".mv-count");

    function apply() {
      var sw = stage.clientWidth, sh = stage.clientHeight, w = nw * scale, h = nh * scale;
      // منع خروج الصورة بالكامل خارج الشاشة
      var mx = Math.max(0, (w - sw) / 2), my = Math.max(0, (h - sh) / 2);
      tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty));
      img.style.transform = "translate(" + (tx - w / 2) + "px," + (ty - h / 2) + "px) scale(" + scale + ")";
      stage.classList.toggle("zoomed", scale > minS + 0.01);
    }
    function fit() {
      if (!nw) return;
      var sw = stage.clientWidth, sh = stage.clientHeight;
      minS = Math.min(sw / nw, sh / nh, 1); // لا نكبّر فوق الحجم الأصلي افتراضيًا
      maxS = Math.max(minS * 6, 3);
      scale = minS; tx = ty = 0; apply();
    }
    function zoomAt(f, cx, cy) {
      var ns = Math.max(minS, Math.min(maxS, scale * f)); if (ns === scale) return;
      var r = stage.getBoundingClientRect(), px = cx - r.left - r.width / 2, py = cy - r.top - r.height / 2, k = ns / scale;
      tx = px - (px - tx) * k; ty = py - (py - ty) * k; scale = ns; apply();
    }
    function show(i) {
      idx = (i + items.length) % items.length;
      var it = items[idx];
      cap.textContent = it.caption || ""; cnt.textContent = (idx + 1) + " / " + items.length;
      load.style.display = ""; img.style.visibility = "hidden"; nw = nh = 0;
      img.onload = function () { nw = img.naturalWidth; nh = img.naturalHeight; img.style.width = nw + "px"; img.style.height = nh + "px"; load.style.display = "none"; img.style.visibility = ""; fit(); preload(idx + 1); preload(idx - 1); };
      img.onerror = function () { load.style.display = "none"; };
      img.src = it.full; img.alt = it.caption || "";
    }
    function preload(i) { if (items.length < 2) return; var p = new Image(); p.src = items[(i + items.length) % items.length].full; }
    function close() {
      v.remove(); document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", key); window.removeEventListener("resize", fit);
    }
    function key(e) {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") show(idx + 1);   // RTL: اليسار = التالي
      else if (e.key === "ArrowRight") show(idx - 1);
      else if (e.key === "+" || e.key === "=") zoomAt(1.4, innerWidth / 2, innerHeight / 2);
      else if (e.key === "-") zoomAt(1 / 1.4, innerWidth / 2, innerHeight / 2);
    }
    document.addEventListener("keydown", key); window.addEventListener("resize", fit);

    v.addEventListener("click", function (e) {
      var b = e.target.closest("[data-a]"); if (!b) return;
      var a = b.getAttribute("data-a"), c = stage.getBoundingClientRect();
      if (a === "close") close(); else if (a === "next") show(idx + 1); else if (a === "prev") show(idx - 1);
      else if (a === "in") zoomAt(1.5, c.left + c.width / 2, c.top + c.height / 2);
      else if (a === "out") zoomAt(1 / 1.5, c.left + c.width / 2, c.top + c.height / 2);
    });
    stage.addEventListener("wheel", function (e) { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); }, { passive: false });

    // مؤشرات: سحب بإصبع/ماوس + قرص بإصبعين + نقر مزدوج + سحب أفقي للتنقل
    var ptrs = {}, last = null, pinch = 0, moved = 0, sx = 0, sy = 0, lastTap = 0;
    stage.addEventListener("pointerdown", function (e) {
      if (e.target.closest("[data-a]")) return;
      stage.setPointerCapture(e.pointerId); ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var n = Object.keys(ptrs).length; moved = 0; sx = e.clientX; sy = e.clientY;
      if (n === 2) { var p = Object.values(ptrs); pinch = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); }
      last = { x: e.clientX, y: e.clientY }; stage.classList.add("drag");
    });
    stage.addEventListener("pointermove", function (e) {
      if (!ptrs[e.pointerId]) return;
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var p = Object.values(ptrs);
      if (p.length === 2) {
        var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        if (pinch) zoomAt(d / pinch, (p[0].x + p[1].x) / 2, (p[0].y + p[1].y) / 2);
        pinch = d; moved = 99;
      } else if (last) {
        var dx = e.clientX - last.x, dy = e.clientY - last.y; moved += Math.abs(dx) + Math.abs(dy);
        if (scale > minS + 0.01) { tx += dx; ty += dy; apply(); }
        last = { x: e.clientX, y: e.clientY };
      }
    });
    function up(e) {
      if (!ptrs[e.pointerId]) return;
      delete ptrs[e.pointerId]; pinch = 0; stage.classList.remove("drag");
      var n = Object.keys(ptrs).length;
      if (n === 1) { var r = Object.values(ptrs)[0]; last = { x: r.x, y: r.y }; return; }
      last = null;
      if (n) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (scale <= minS + 0.01 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { show(dx < 0 ? idx + 1 : idx - 1); return; }
      if (moved < 8) { // نقرة: مزدوجة = تكبير/رجوع، ومفردة على الخلفية = إغلاق
        var now = Date.now();
        if (now - lastTap < 320) { lastTap = 0; if (scale > minS + 0.01) fit(); else zoomAt(Math.min(maxS / minS, 2.5), e.clientX, e.clientY); }
        else {
          lastTap = now;
          var rc = img.getBoundingClientRect();
          if (e.clientX < rc.left || e.clientX > rc.right || e.clientY < rc.top || e.clientY > rc.bottom) close();
        }
      }
    }
    stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
    show(start);
  }

  /* ---------- التحميل ---------- */
  var KEY = "mem:list";
  var cached = null;
  try { cached = sessionStorage.getItem(KEY); if (cached) render(JSON.parse(cached)); } catch (_) {}
  fetch("/api/memories", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (list) {
    var j = JSON.stringify(list);
    if (j !== cached) { try { sessionStorage.setItem(KEY, j); } catch (_) {} render(list); }
  }).catch(function () {
    if (!cached) { grid.innerHTML = ""; empty.hidden = false; empty.textContent = "تعذر تحميل الصور حاليًا."; }
  });
})();
