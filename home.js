/* home.js — تحميل أقسام الصفحة الرئيسية (المهارات / الأعمال / التقييمات) */

initReveal("section");

function starsHtml(rating) {
  const n = Math.max(0, Math.min(5, parseInt(rating, 10) || 0));
  let html = "";
  for (let i = 0; i < 5; i++) html += `<i class="fas fa-star${i < n ? "" : " text-line"}"></i>`;
  return html;
}

function initials(name) {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "؟";
  if (parts.length === 1) return parts[0].slice(0, 2);
  return parts[0].slice(0, 1) + parts[1].slice(0, 1);
}

function showEmpty(emptyEl, text) {
  // إخفاء رسالة "جاري التحميل" لو لسه ظاهرة
  const base = emptyEl.id.replace("-empty", "");
  const box = document.querySelector(`#${base}-grid, #${base}s-grid, #${base}-container`);
  if (box && box.textContent.trim().startsWith("جاري")) box.innerHTML = "";
  emptyEl.textContent = text;
  emptyEl.classList.remove("hidden");
}

/* ---------- Skills ---------- */
function renderSkills(data) {
  const container = document.getElementById("skills-container");
  const empty = document.getElementById("skills-empty");
  if (!data || data.length === 0) {
    container.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");
  const groups = {};
  data.forEach((s) => {
    const cat = s.category || "عام";
    (groups[cat] = groups[cat] || []).push(s);
  });
  container.innerHTML = Object.keys(groups)
    .map(
      (cat) => `
      <div>
        <h3 class="skill-cat mono text-sm mb-6 flex items-center gap-2">
          <i class="fas fa-layer-group"></i> ${escapeHtml(cat)}
        </h3>
        <div class="grid grid-cols-2 gap-4">
          ${groups[cat]
            .map(
              (s) => `
            <div class="skill-card" style="--sc:${/^#[0-9a-fA-F]{3,8}$/.test(s.icon_color || "") ? s.icon_color : "#5eead4"}">
              <span class="skill-ico"><i class="${escapeHtml(s.icon || "fas fa-code")}"></i></span>
              <span class="skill-name">${escapeHtml(s.name)}</span>
            </div>`,
            )
            .join("")}
        </div>
      </div>`,
    )
    .join("");
}

/* ---------- Projects ---------- */
function ribbonHtml(p) {
  const text = (p.ribbon_text || "").trim();
  if (!text) return "";
  const bg = /^#[0-9a-fA-F]{6}$/.test(p.ribbon_color || "") ? p.ribbon_color : "#ffb454";
  const n = parseInt(bg.slice(1), 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  const fg = lum > 0.6 ? "#070a10" : "#ffffff";
  return `<span class="project-ribbon" style="background:${bg};color:${fg}">${escapeHtml(text)}</span>`;
}

let ALL_PROJECTS = [];
let PROJECT_INDEX = 0;
const TAPE_COLORS = [["#d0382c","#fff"],["#2c5caf","#fff"],["#4ca64c","#15210f"],["#fdd71e","#221f1a"],["#d9b084","#221f1a"],["#b3c6f7","#221f1a"],["#b5d9a8","#221f1a"]];

function drawProjects() {
  const root = document.getElementById("projects-grid");
  const n = ALL_PROJECTS.length;
  const num = (i) => String(i + 1).padStart(2, "0");
  const color = (i) => { const [c, t] = TAPE_COLORS[i % 7]; return `--c:${c};--t:${t}`; };
  if (!root.querySelector(".tv")) {
    const tapes = ALL_PROJECTS.slice(0, 7).map((p, i) => ({ p, i })).reverse();
    root.innerHTML = `
      <div class="tv-stage">
        <div class="tv-shelf"></div><div class="tv-leg" style="left:8.3%"></div><div class="tv-leg" style="left:86.6%"></div>
        <div id="tv-tapes"></div>
        <div class="tv">
          <div class="tv-screen"><div></div></div><span class="tv-ch"></span><span class="tv-knob"></span><span class="tv-speaker"></span><span class="tv-line"></span>
          <span class="tv-dots"><i></i><i></i><i></i><i></i></span>
          <div class="tv-keys">${ALL_PROJECTS.map((p, i) => `<button type="button" data-i="${i}" style="${color(i)}" aria-label="${escapeHtml(p.title)}">${num(i)}</button>`).join("")}</div>
          <span class="tv-model">MH • 01</span><span class="tv-foot" style="left:10%"></span><span class="tv-foot" style="right:10%"></span>
        </div>
      </div>
      <div class="tv-info" dir="rtl"></div>`;
    root.querySelector("#tv-tapes").dataset.count = tapes.length;
  }
  /* الرف يعرض 7 شرائط، ويتحرك كمجموعة عند وجود أكثر من ذلك */
  const start = Math.floor(PROJECT_INDEX / 7) * 7;
  root.querySelector("#tv-tapes").innerHTML = ALL_PROJECTS.slice(start, start + 7)
    .map((p, k) => {
      const i = start + k;
      return `<button type="button" class="tape" title="${escapeHtml(p.title)}" data-i="${i}" style="${color(i)};--i:${Math.min(7, n - start) - 1 - k + (7 - Math.min(7, n - start))}" aria-pressed="${i === PROJECT_INDEX}"><b>${num(i)}</b><span><em style="--fs:${Math.max(15, Math.min(24, Math.floor(430 / String(p.title).length)))}">${escapeHtml(p.title)}</em></span><i></i></button>`;
    }).join("");
  const p = ALL_PROJECTS[PROJECT_INDEX];
  root.querySelector(".tv-screen div").innerHTML = p.image_url
    ? `<img src="${escapeHtml(safeUrl(p.image_url))}" alt="${escapeHtml(p.title)}" />`
    : escapeHtml(p.title);
  root.querySelector(".tv-ch").textContent = "CH " + num(PROJECT_INDEX);
  root.querySelector(".tv-knob").style.rotate = `${50 - PROJECT_INDEX * 50}deg`;
  root.querySelectorAll(".tv-keys button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.i === PROJECT_INDEX));
  root.querySelector(".tv-info").innerHTML = `
    <div><h3>${escapeHtml(p.title)}</h3><small>${escapeHtml(p.badge || "WEB APP")}</small></div>
    <p>${escapeHtml(p.description)}</p>
    ${p.link_url ? `<a class="tv-cta" href="${escapeHtml(safeUrl(p.link_url))}" target="_blank" rel="noopener">تفاصيل المشروع ↗</a>` : `<span class="tv-cta">قريبًا</span>`}`;
  document.getElementById("tv-count").textContent = `${num(PROJECT_INDEX)} / ${num(n - 1)}`;
}

function renderProjects(data) {
  const root = document.getElementById("projects-grid");
  const empty = document.getElementById("projects-empty");
  const nav = document.getElementById("tv-nav");
  const section = document.getElementById("projects");
  nav.hidden = !data || !data.length;
  if (!data || !data.length) {
    root.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");
  ALL_PROJECTS = data;
  PROJECT_INDEX = 0;
  root.innerHTML = "";
  if (!section.dataset.bound) {
    section.dataset.bound = "1";
    section.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-i], button[data-step]");
      if (!b) return;
      const len = ALL_PROJECTS.length;
      PROJECT_INDEX = b.dataset.i !== undefined ? +b.dataset.i : (PROJECT_INDEX + +b.dataset.step + len) % len;
      drawProjects();
    });
  }
  drawProjects();
}

/* ---------- Reviews ---------- */
function renderReviews(data) {
  const grid = document.getElementById("reviews-grid");
  const empty = document.getElementById("reviews-empty");
  const sum = document.getElementById("reviews-summary");
  if (!data || data.length === 0) {
    grid.innerHTML = "";
    sum.classList.add("hidden");
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");
  const avg = data.reduce((a, r) => a + (parseInt(r.rating, 10) || 0), 0) / data.length;
  sum.innerHTML = `<span class="rev-avg">${avg.toFixed(1)}</span><div><div class="rev-stars">${starsHtml(Math.round(avg))}</div><small>من ${data.length} تقييم</small></div>`;
  sum.classList.remove("hidden");
  const hues = ["#5eead4", "#8b7bff", "#f472b6", "#ffc46b", "#60a5fa", "#34d399"];
  grid.innerHTML = data
    .map(
      (r, i) => `
      <article class="rev-card" style="--sc:${hues[i % hues.length]}">
        <i class="fas fa-quote-right rev-q"></i>
        <div class="rev-stars">${starsHtml(r.rating)}</div>
        <p class="rev-text">${escapeHtml(r.review_text)}</p>
        <div class="rev-who">
          <span class="rev-av">${escapeHtml(initials(r.client_name))}</span>
          <div>
            <div class="rev-name">${escapeHtml(r.client_name)}</div>
            <div class="rev-role">${escapeHtml(r.client_role || "عميل")}</div>
          </div>
        </div>
      </article>`,
    )
    .join("");
}

(function () {
  const track = document.getElementById("reviews-grid");
  const go = (dir) => track.scrollBy({ left: dir * track.clientWidth * 0.8, behavior: "smooth" });
  /* الصفحة RTL: "التالي" = تحرك لليسار (قيمة سالبة) */
  document.getElementById("rev-next").addEventListener("click", () => go(-1));
  document.getElementById("rev-prev").addEventListener("click", () => go(1));
})();


/* ---------- شهاداتي (سلايدر — البيانات من MongoDB عبر /api/certificates) ---------- */
(function () {
  const track = document.getElementById("cert-track");
  const dotsBox = document.getElementById("cert-dots");
  const empty = document.getElementById("cert-empty");
  const prev = document.getElementById("cert-prev");
  const next = document.getElementById("cert-next");
  if (!track) return;
  let slides = [], idx = 0, timer = null;

  const show = (i, smooth) => {
    if (!slides.length) return;
    idx = (i + slides.length) % slides.length;
    // تمرير أفقي داخل السلايدر فقط — بدون ما الصفحة تنزل أو تطلع
    const tr = track.getBoundingClientRect(), sr = slides[idx].getBoundingClientRect();
    track.scrollBy({ left: (sr.left + sr.width / 2) - (tr.left + tr.width / 2), behavior: smooth === false ? "auto" : "smooth" });
  };
  const sync = () => {
    const slideRects = slides.map((s) => Math.abs(s.getBoundingClientRect().left - track.getBoundingClientRect().left));
    const i = slideRects.indexOf(Math.min.apply(null, slideRects));
    idx = i < 0 ? 0 : i;
    dotsBox.querySelectorAll("button").forEach((d, k) => d.classList.toggle("on", k === idx));
  };
  // التغيير التلقائي متوقف: الشهادات بتتحرك بس لما الزائر يضغط الأسهم أو النقاط أو يسحب
  const start = () => { clearInterval(timer); };

  function rebuild() {
    slides = Array.from(track.children).filter((s) => s.classList.contains("cert-slide"));
    const multi = slides.length > 1;
    prev.hidden = next.hidden = !multi;
    dotsBox.innerHTML = multi ? slides.map((_, i) => `<button type="button" aria-label="الشهادة ${i + 1}"${i === 0 ? ' class="on"' : ""}></button>`).join("") : "";
    idx = Math.min(idx, Math.max(0, slides.length - 1));
    if (!slides.length) { empty.classList.remove("hidden"); track.innerHTML = ""; } else empty.classList.add("hidden");
  }

  function render(data) {
    data = (data || []).filter((c) => c && c.image_url);
    clearInterval(timer);
    if (!data || !data.length) {
      track.innerHTML = "";
      dotsBox.innerHTML = "";
      empty.classList.remove("hidden");
      prev.hidden = next.hidden = true;
      return;
    }
    empty.classList.add("hidden");
    track.innerHTML = data
      .map((c, i) => `
        <figure class="cert-slide" aria-roledescription="slide" aria-label="${i + 1} / ${data.length}">
          <img src="${escapeHtml(safeUrl(c.image_url))}" alt="شهادة ${i + 1}" ${i > 1 ? 'loading="lazy"' : ""} decoding="async" />
        </figure>`)
      .join("");
    // صورة فشلت: نعيد المحاولة مرة قبل ما نشيل الشريحة (فشل مؤقت مايمسحش الشهادة)
    track.querySelectorAll("img").forEach((im) => im.addEventListener("error", () => {
      if (!im.dataset.retry) { im.dataset.retry = "1"; setTimeout(() => { im.src = im.src + (im.src.indexOf("?") > -1 ? "&" : "?") + "r=1"; }, 800); return; }
      const sl = im.closest(".cert-slide"); if (sl) sl.remove();
      rebuild();
    }));
    slides = Array.from(track.children);
    const multi = slides.length > 1;
    prev.hidden = next.hidden = !multi;
    dotsBox.innerHTML = multi ? data.map((c, i) => `<button type="button" aria-label="الشهادة ${i + 1}"${i === 0 ? ' class="on"' : ""}></button>`).join("") : "";
    idx = 0;
    start();
  }

  prev.addEventListener("click", () => { show(idx - 1); start(); });
  next.addEventListener("click", () => { show(idx + 1); start(); });
  dotsBox.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    show(Array.prototype.indexOf.call(dotsBox.children, b));
    start();
  });
  let t;
  track.addEventListener("scroll", () => { clearTimeout(t); t = setTimeout(sync, 60); }, { passive: true });
  track.addEventListener("pointerenter", () => clearInterval(timer));
  track.addEventListener("pointerleave", start);
  track.addEventListener("touchstart", () => clearInterval(timer), { passive: true });

  const KEY = "certs:v3";
  let cached = null;
  try { cached = sessionStorage.getItem(KEY); if (cached) render(JSON.parse(cached)); } catch (_) {}
  fetch("/api/certificates")
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((fresh) => {
      const s = JSON.stringify(fresh);
      if (s === cached) return;
      try { sessionStorage.setItem(KEY, s); } catch (_) {}
      render(fresh);
    })
    .catch((err) => {
      console.warn("الشهادات:", err);
      if (!cached) { track.innerHTML = ""; empty.textContent = "تعذر تحميل الشهادات حاليًا، حاول لاحقًا."; empty.classList.remove("hidden"); }
    });
})();

/* ---------- الأخبار والإعلانات (أعلى الصفحة، فوق صورتي) ---------- */
let newsTimer = null;
const NEWS_ICONS = { "خبر": "fa-newspaper", "إعلان": "fa-bullhorn", "عرض": "fa-tag", "تنبيه": "fa-bell" };

function renderNews(data) {
  const box = document.getElementById("news");
  if (!box) return;
  clearInterval(newsTimer);

  let closed = [];
  try { closed = JSON.parse(localStorage.getItem("news-closed") || "[]"); } catch (_) {}
  const items = (data || []).filter((n) => n && !closed.includes(n.id));
  if (!items.length) {
    box.hidden = true;
    box.innerHTML = "";
    return;
  }

  const multi = items.length > 1;
  const slides = items
    .map((n, i) => {
      const icon = NEWS_ICONS[n.kind] || "fa-bullhorn";
      const external = /^https?:/i.test(n.link_url || "");
      const btn = n.link_url
        ? `<a class="news-btn" href="${escapeHtml(safeUrl(n.link_url))}"${external ? ' target="_blank" rel="noopener"' : ""}>${escapeHtml(n.link_text || "اعرف أكثر")} <i class="fas fa-arrow-left"></i></a>`
        : "";
      const img = n.image_url
        ? `<div class="news-img"><img src="${escapeHtml(safeUrl(n.image_url))}" alt="${escapeHtml(n.title)}" decoding="async" /></div>`
        : "";
      return `
        <article class="news-slide${i === 0 ? " is-on" : ""}${n.image_url ? " has-img" : ""}">
          ${img}
          <div class="news-body">
            <span class="news-tag"><i class="fas ${icon}"></i> ${escapeHtml(n.kind || "إعلان")}</span>
            <h2 class="news-title">${escapeHtml(n.title)}</h2>
            ${n.body ? `<p class="news-text">${escapeHtml(n.body)}</p>` : ""}
            ${btn}
          </div>
        </article>`;
    })
    .join("");

  const nav = multi
    ? `<div class="news-nav">
         <button type="button" class="news-arrow" data-d="-1" aria-label="السابق"><i class="fas fa-chevron-right"></i></button>
         <div class="news-dots">${items.map((_, i) => `<button type="button" data-i="${i}" aria-label="الخبر ${i + 1}"${i === 0 ? ' class="on"' : ""}></button>`).join("")}</div>
         <button type="button" class="news-arrow" data-d="1" aria-label="التالي"><i class="fas fa-chevron-left"></i></button>
       </div>`
    : "";

  box.innerHTML = `
    <div class="news-card" role="region" aria-label="آخر الأخبار والإعلانات">
      <div class="news-inner">
        <button type="button" class="news-close" aria-label="إغلاق"><i class="fas fa-xmark"></i></button>
        ${slides}
        ${nav}
      </div>
    </div>`;
  box.hidden = false;

  let idx = 0;
  const slideEls = box.querySelectorAll(".news-slide");
  const dotEls = box.querySelectorAll(".news-dots button");
  const go = (i) => {
    idx = (i + items.length) % items.length;
    slideEls.forEach((s, k) => s.classList.toggle("is-on", k === idx));
    dotEls.forEach((d, k) => d.classList.toggle("on", k === idx));
  };
  box.querySelectorAll(".news-arrow").forEach((b) => b.addEventListener("click", () => { go(idx + parseInt(b.dataset.d, 10)); }));
  dotEls.forEach((d) => d.addEventListener("click", () => go(parseInt(d.dataset.i, 10))));

  const start = () => {
    clearInterval(newsTimer);
    if (multi && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) newsTimer = setInterval(() => go(idx + 1), 7000);
  };
  box.onpointerenter = () => clearInterval(newsTimer);
  box.onpointerleave = start;
  start();

  box.querySelector(".news-close").addEventListener("click", () => {
    try { localStorage.setItem("news-closed", JSON.stringify(closed.concat(items.map((n) => n.id)).slice(-50))); } catch (_) {}
    clearInterval(newsTimer);
    box.hidden = true;
  });
}

sbLoad("news", "select=id,kind,title,body,image_url,link_url,link_text&order=created_at.desc&limit=5", renderNews).catch((err) => console.warn("الأخبار:", err));

const ORDER = "order=order_index.asc,created_at.desc";

// الطلبات الثلاثة بتشتغل بالتوازي
[
  ["skills", `select=id,name,category,icon,icon_color&${ORDER}`, renderSkills, "skills-empty", "المهارات"],
  ["projects", `select=*&${ORDER}`, renderProjects, "projects-empty", "الأعمال"],
  ["reviews", `select=id,client_name,client_role,review_text,rating&${ORDER}`, renderReviews, "reviews-empty", "التقييمات"],
].forEach(([table, q, render, emptyId, label]) => {
  sbLoad(table, q, render).catch((err) => {
    console.error(`تعذر تحميل ${label}:`, err);
    // لو في نسخة معروضة من الكاش منمسحهاش
    const el = document.getElementById(emptyId);
    if (el && el.classList.contains("hidden") === false) showEmpty(el, `تعذر تحميل ${label} حاليًا، حاول لاحقًا.`);
    else if (el && !sessionStorage.getItem("sb:" + table + "?" + q)) showEmpty(el, `تعذر تحميل ${label} حاليًا، حاول لاحقًا.`);
  });
});

/* ---------- نموذج التواصل → رسالة واتساب جاهزة ---------- */
(function () {
  const form = document.getElementById("ct-form");
  if (!form) return;
  const nameEl = document.getElementById("ct-name");
  const msgEl = document.getElementById("ct-msg");
  const topics = document.getElementById("ct-topics");
  const prev = document.getElementById("ct-preview");
  let topic = "موقع تعريفي";

  const build = () => {
    const n = nameEl.value.trim();
    const m = msgEl.value.trim();
    return (
      "مرحبا محمد" + (n ? "، أنا " + n : "") + ".\n" +
      "مهتم بـ: " + topic + "." +
      (m ? "\nفكرتي: " + m : "")
    );
  };
  const paint = () => { if (prev) prev.textContent = build(); };

  topics.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-t]");
    if (!b) return;
    topics.querySelectorAll("button").forEach((x) => x.classList.remove("on"));
    b.classList.add("on");
    topic = b.dataset.t;
    paint();
  });
  nameEl.addEventListener("input", paint);
  msgEl.addEventListener("input", paint);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    window.open("https://wa.me/201110742678?text=" + encodeURIComponent(build()), "_blank", "noopener");
  });
  paint();
})();

/* سحب الشاشة يمينًا ويسارًا للتنقل بين المشاريع */
(() => {
  const sec = document.getElementById("projects");
  if (!sec) return;
  let x = null, y = 0;
  sec.addEventListener("touchstart", (e) => {
    x = e.target.closest(".tv-screen") ? e.touches[0].clientX : null;
    y = e.touches[0].clientY;
  }, { passive: true });
  sec.addEventListener("touchend", (e) => {
    if (x === null) return;
    const dx = e.changedTouches[0].clientX - x;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(e.changedTouches[0].clientY - y)) return;
    sec.querySelector(`[data-step="${dx > 0 ? 1 : -1}"]`).click();
  }, { passive: true });
})();
