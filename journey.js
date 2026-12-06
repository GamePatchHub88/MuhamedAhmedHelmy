/* =========================================================
   رحلتي في التطور — البيانات بتيجي من قاعدة البيانات (/api/journey)
   وبتتضاف من لوحة الإدارة ← تبويب "رحلتي" (عنوان + صورة أو اتنين).
   المصفوفة تحت مجرد نموذج احتياطي يظهر لو الـ API فاضي أو مش شغال.
========================================================= */
window.JOURNEY = [
  {
    title: "رحلة في المتحف المصري الكبير",
    date: "2026",
    text: "",
    images: ["journey/gem-1.jpg"]
  }
  // ,{ title: "عنوان قصير", date: "2025", text: "جملة اختيارية", images: ["journey/2.jpg", "journey/3.jpg"] }
];

(function () {
  var root = document.getElementById("journey-map");
  if (!root) return;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  function render(items) {
  var sec = document.getElementById("journey");
  if (sec) sec.hidden = !items.length;
  root.innerHTML =
    '<svg class="jm-svg" aria-hidden="true"><path class="jm-bg"/><path class="jm-fg"/></svg><ol class="jm-stops">' +
    items.map(function (it, i) {
      var imgs = (it.images || []).slice(0, 2);
      var pics = imgs.length
        ? '<div class="jm-pics n' + imgs.length + '">' + imgs.map(function (s) { return '<img src="' + esc(s) + '" alt="' + esc(it.title) + '" loading="lazy" decoding="async">'; }).join("") + "</div>"
        : "";
      return '<li class="jm-stop ' + (i % 2 ? "alt" : "") + '"><span class="jm-pin"><i class="fas fa-location-dot"></i></span>' +
        '<div class="jm-card">' + pics + '<div class="jm-body">' +
        (it.date ? '<span class="mono jm-date">' + esc(it.date) + "</span>" : "") +
        "<h3>" + esc(it.title) + "</h3>" + (it.text ? "<p>" + esc(it.text) + "</p>" : "") + "</div></div></li>";
    }).join("") + "</ol>";

  var draw = function () {
    var svg = root.querySelector(".jm-svg"), pins = root.querySelectorAll(".jm-pin");
    var r = root.getBoundingClientRect(), pts = [];
    svg.setAttribute("viewBox", "0 0 " + r.width + " " + r.height);
    svg.style.height = r.height + "px";
    pins.forEach(function (p) { var b = p.getBoundingClientRect(); pts.push([b.left - r.left + b.width / 2, b.top - r.top + b.height / 2]); });
    if (pts.length < 1) return;
    pts.unshift([r.width / 2, 0]); pts.push([r.width / 2, r.height]);
    var d = "M" + pts[0][0] + " " + pts[0][1];
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], my = (a[1] + b[1]) / 2;
      d += " C" + a[0] + " " + my + " " + b[0] + " " + my + " " + b[0] + " " + b[1];
    }
    svg.querySelectorAll("path").forEach(function (p) { p.setAttribute("d", d); });
  };
  window.__jmDraw = draw;
  root.querySelectorAll("img").forEach(function (im) { im.addEventListener("load", draw); });
  draw();
  }
  window.addEventListener("resize", function () { if (window.__jmDraw) window.__jmDraw(); });
  window.addEventListener("load", function () { if (window.__jmDraw) window.__jmDraw(); });
  render(window.JOURNEY || []);
  fetch("/api/journey").then(function (r) { return r.ok ? r.json() : []; }).then(function (data) {
    if (Array.isArray(data) && data.length) render(data.map(function (d) { return { title: d.title, date: d.date, text: d.text, images: d.images }; }));
  }).catch(function () {});
})();
