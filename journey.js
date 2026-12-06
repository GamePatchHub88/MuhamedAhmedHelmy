/* =========================================================
   رحلتي في التطور — خريطة تفاعلية
   البيانات من قاعدة البيانات (/api/journey) وبتتضاف من لوحة الإدارة ← تبويب "رحلتي".
   لو مفيش محطات، القسم بيتخفي تلقائيًا.
========================================================= */
window.JOURNEY = [];

(function () {
  var root = document.getElementById("journey-map");
  if (!root) return;
  var sec = document.getElementById("journey");
  var statsEl = document.getElementById("journey-stats");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var geom = null, raf = 0, live = true, mt = 0;
  function schedMeasure() { clearTimeout(mt); mt = setTimeout(measure, 120); }

  function lightbox(src) {
    var lb = document.createElement("div");
    lb.className = "jm-lb"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true");
    lb.innerHTML = '<img src="' + esc(src) + '" alt=""><button type="button" aria-label="إغلاق"><i class="fas fa-xmark"></i></button>';
    var close = function () { lb.remove(); document.removeEventListener("keydown", key); };
    var key = function (e) { if (e.key === "Escape") close(); };
    lb.addEventListener("click", close); document.addEventListener("keydown", key);
    document.body.appendChild(lb); lb.querySelector("button").focus();
  }

  function stats(items) {
    if (!statsEl) return;
    var photos = items.reduce(function (a, it) { return a + (it.images || []).length; }, 0);
    var years = items.map(function (it) { var m = /(19|20)\d{2}/.exec(it.date || ""); return m ? +m[0] : 0; }).filter(Boolean);
    var chips = ['<span class="jm-chip"><i class="fas fa-location-dot"></i> محطات <b>' + items.length + "</b></span>",
      '<span class="jm-chip"><i class="fas fa-images"></i> صور <b>' + photos + "</b></span>"];
    if (years.length) {
      var a = Math.min.apply(null, years), z = Math.max.apply(null, years);
      chips.push('<span class="jm-chip"><i class="fas fa-calendar-days"></i> <b>' + (a === z ? a : a + " – " + z) + "</b></span>");
    }
    statsEl.innerHTML = chips.join("");
  }

  function render(items) {
    if (sec) sec.hidden = !items.length;
    stats(items);
    root.innerHTML =
      '<svg class="jm-svg" aria-hidden="true"><defs><linearGradient id="jm-grad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1000"><stop offset="0" stop-color="#f3d48a"/><stop offset=".6" stop-color="#d9a441"/><stop offset="1" stop-color="#5eead4"/></linearGradient></defs><path class="jm-bg"/><path class="jm-fg"/></svg>' +
      '<div class="jm-trav" aria-hidden="true" style="background-image:url(profile.webp)"></div><ol class="jm-stops">' +
      items.map(function (it, i) {
        var imgs = (it.images || []).slice(0, 2);
        var pics = imgs.length ? '<div class="jm-pics n' + imgs.length + '">' + imgs.map(function (s) {
          return '<button type="button" data-full="' + esc(s) + '" aria-label="عرض الصورة بالحجم الكامل"><img src="' + esc(s) + '" alt="' + esc(it.title) + '" loading="lazy" decoding="async"></button>';
        }).join("") + "</div>" : "";
        return '<li class="jm-stop' + (i % 2 ? " alt" : "") + '"><span class="jm-pin"><i class="fas fa-location-dot"></i></span><span class="jm-no mono">STOP ' + pad(i + 1) + "</span>" +
          '<div class="jm-card">' + pics + '<div class="jm-body">' +
          (it.date ? '<span class="mono jm-date">' + esc(it.date) + "</span>" : "") +
          "<h3>" + esc(it.title) + "</h3>" + (it.text ? "<p>" + esc(it.text) + "</p>" : "") + "</div></div></li>";
      }).join("") + "</ol>";
    root.querySelectorAll("[data-full]").forEach(function (b) { b.addEventListener("click", function () { lightbox(b.getAttribute("data-full")); }); });
    root.querySelectorAll(".jm-pics img").forEach(function (im) {
      im.addEventListener("load", schedMeasure);
      // صورة فشلت: نجرّب مرة تانية، ولو فشلت نشيلها بدل ما تبان مكسورة
      im.addEventListener("error", function () {
        if (!im.dataset.retry) { im.dataset.retry = "1"; setTimeout(function () { im.src = im.src + (im.src.indexOf("?") > -1 ? "&" : "?") + "r=1"; }, 800); return; }
        var b = im.closest("button"), box = im.closest(".jm-pics");
        if (b) b.remove();
        if (box && !box.children.length) box.remove(); else if (box) box.className = "jm-pics n" + box.children.length;
        schedMeasure();
      });
    });
    observe();
    measure();
  }

  // الكروت تظهر تدريجيًا لما توصلها
  var io = null;
  function observe() {
    if (io) io.disconnect();
    var stops = root.querySelectorAll(".jm-stop");
    if (reduce || !("IntersectionObserver" in window)) { stops.forEach(function (s) { s.classList.add("on"); }); return; }
    io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("on"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -15% 0px", threshold: 0.05 });
    stops.forEach(function (s) { io.observe(s); });
  }

  // رسم المسار المتعرّج بين الدبابيس
  function measure() {
    var svg = root.querySelector(".jm-svg"), pins = root.querySelectorAll(".jm-pin");
    if (!svg || !pins.length) { geom = null; return; }
    var r = root.getBoundingClientRect(), pts = [];
    svg.setAttribute("viewBox", "0 0 " + r.width + " " + r.height);
    svg.style.height = r.height + "px";
    var ys = [], lis = [];
    pins.forEach(function (p) { var b = p.getBoundingClientRect(); pts.push([b.left - r.left + b.width / 2, b.top - r.top + b.height / 2]); ys.push(b.top - r.top + b.height / 2); lis.push(p.parentNode); });
    pts.unshift([pts[0][0], 0]); pts.push([pts[pts.length - 1][0], r.height]);
    var d = "M" + pts[0][0] + " " + pts[0][1];
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], my = (a[1] + b[1]) / 2;
      d += " C" + a[0] + " " + my + " " + b[0] + " " + my + " " + b[0] + " " + b[1];
    }
    svg.querySelector("#jm-grad").setAttribute("y2", r.height);
    var bg = svg.querySelector(".jm-bg"), fg = svg.querySelector(".jm-fg");
    bg.setAttribute("d", d); fg.setAttribute("d", d);
    var len = fg.getTotalLength();
    fg.style.strokeDasharray = len; 
    geom = { fg: fg, len: len, ys: ys, lis: lis, state: [], trav: root.querySelector(".jm-trav") };
    update();
  }

  // التقدّم مع السكرول: المسار الذهبي يتلوّن + صورتك تتحرك عليه
  function update() {
    raf = 0;
    if (!geom) return;
    var r = root.getBoundingClientRect(), vh = window.innerHeight;
    var p = reduce ? 1 : Math.max(0, Math.min(1, (vh * 0.55 - r.top) / r.height));
    geom.fg.style.strokeDashoffset = geom.len * (1 - p);
    var pt = geom.fg.getPointAtLength(geom.len * p);
    geom.trav.style.transform = "translate(" + pt.x + "px," + pt.y + "px)";
    geom.trav.style.opacity = p > 0.005 && p < 0.995 ? 1 : 0;
    for (var i = 0; i < geom.ys.length; i++) {
      var on = geom.ys[i] <= pt.y + 2;
      if (geom.state[i] !== on) { geom.state[i] = on; geom.lis[i].classList.toggle("reached", on); }
    }
  }
  function tick() { if (live && !raf) raf = requestAnimationFrame(update); }
  window.addEventListener("scroll", tick, { passive: true });
  window.addEventListener("resize", schedMeasure);
  window.addEventListener("load", schedMeasure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedMeasure);
  if (window.ResizeObserver) new ResizeObserver(schedMeasure).observe(root);
  // السكرول بيتحسب بس لما الخريطة قدام العين
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { live = es[0].isIntersecting; if (live) tick(); }, { rootMargin: "200px 0px" }).observe(root);

  render(window.JOURNEY || []);
  var load = function () { fetch("/api/journey").then(function (r) { return r.ok ? r.json() : []; }).then(function (data) {
    if (Array.isArray(data)) render(data.map(function (d) { return { title: d.title, date: d.date, text: d.text, images: d.images }; }));
  }).catch(function () {}); };
  // تحميل البيانات بعد ما الصفحة تخلص تحميل الأساسيات
  if (window.requestIdleCallback) requestIdleCallback(load, { timeout: 2500 }); else setTimeout(load, 1200);
})();
