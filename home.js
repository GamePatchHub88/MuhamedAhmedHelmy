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
let PROJECT_FILTER = "all";

let PROJECT_INDEX = 0;

function projectMedia(p, title) {
  return p.image_url
    ? `<img src="${escapeHtml(safeUrl(p.image_url))}" alt="${title}" loading="lazy" decoding="async" />`
    : `<i class="${escapeHtml(p.icon || "fas fa-globe")}"></i>`;
}

/* شاشة عرض كبيرة للمشروع المختار + شريط للتنقل بين المشاريع */
function showProject(list, i, focus) {
  const grid = document.getElementById("projects-grid");
  PROJECT_INDEX = (i + list.length) % list.length;
  const p = list[PROJECT_INDEX];
  const title = escapeHtml(p.title);
  const href = p.link_url ? escapeHtml(safeUrl(p.link_url)) : "";
  grid.querySelector(".show-screen").innerHTML = ribbonHtml(p) + projectMedia(p, title);
  grid.querySelector(".show-info").innerHTML = `
    <span class="show-badge">${escapeHtml(p.badge || "WEB APP")}</span>
    <h3>${title}</h3>
    <p>${escapeHtml(p.description)}</p>
    ${href ? `<a class="show-cta" href="${href}" target="_blank" rel="noopener">زيارة الموقع <i class="fas fa-arrow-up-right-from-square"></i></a>` : `<span class="show-soon">قريبًا</span>`}`;
  grid.querySelector(".show-count").textContent = `${PROJECT_INDEX + 1} / ${list.length}`;
  const tabs = grid.querySelectorAll(".show-tab");
  tabs.forEach((t, n) => t.setAttribute("aria-pressed", n === PROJECT_INDEX));
  const rail = grid.querySelector(".show-rail");
  const tab = tabs[PROJECT_INDEX];
  // تمرير الشريط فقط بدون تحريك الصفحة
  rail.scrollBy({ left: tab.getBoundingClientRect().left - rail.getBoundingClientRect().left - (rail.clientWidth - tab.clientWidth) / 2, behavior: "smooth" });
  if (focus) tab.focus({ preventScroll: true });
}

function drawShowcase(list) {
  const grid = document.getElementById("projects-grid");
  grid.className = "prj-show";
  grid.innerHTML = `
    <div class="show-main">
      <div class="show-window">
        <div class="show-bar" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="show-screen"></div>
      </div>
      <div class="show-side">
        <div class="show-info" aria-live="polite"></div>
        <div class="show-pager">
          <button type="button" data-step="-1" aria-label="المشروع السابق"><i class="fas fa-chevron-right"></i></button>
          <span class="show-count" dir="ltr"></span>
          <button type="button" data-step="1" aria-label="المشروع التالي"><i class="fas fa-chevron-left"></i></button>
        </div>
      </div>
    </div>
    <div class="show-rail" role="group" aria-label="اختر مشروعًا">
      ${list.map((p, n) => `<button type="button" class="show-tab" data-i="${n}"><span class="show-thumb">${projectMedia(p, "")}</span><bdi>${escapeHtml(p.title)}</bdi></button>`).join("")}
    </div>`;
  grid.onclick = (e) => {
    const step = e.target.closest("[data-step]");
    const tab = e.target.closest(".show-tab");
    if (step) showProject(list, PROJECT_INDEX + Number(step.dataset.step));
    else if (tab) showProject(list, Number(tab.dataset.i));
  };
  grid.onkeydown = (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    showProject(list, PROJECT_INDEX + (e.key === "ArrowLeft" ? 1 : -1), true);
  };
  showProject(list, 0);
}

function drawProjects() {
  const grid = document.getElementById("projects-grid");
  const filters = document.getElementById("projects-filters");
  const cats = [];
  ALL_PROJECTS.forEach((p) => {
    const c = (p.badge || "WEB APP").trim();
    if (!cats.includes(c)) cats.push(c);
  });
  if (PROJECT_FILTER !== "all" && !cats.includes(PROJECT_FILTER)) PROJECT_FILTER = "all";
  if (filters) {
    filters.innerHTML =
      cats.length > 1
        ? [["all", "الكل", ALL_PROJECTS.length]]
            .concat(cats.map((c) => [c, c, ALL_PROJECTS.filter((p) => (p.badge || "WEB APP").trim() === c).length]))
            .map(
              ([k, label, n]) =>
                `<button type="button" class="cat-chip${k === PROJECT_FILTER ? " active" : ""}" data-cat="${escapeHtml(k)}">${escapeHtml(label)}<span class="n">${n}</span></button>`,
            )
            .join("")
        : "";
  }
  const list = PROJECT_FILTER === "all" ? ALL_PROJECTS : ALL_PROJECTS.filter((p) => (p.badge || "WEB APP").trim() === PROJECT_FILTER);
  drawShowcase(list);
}

function renderProjects(data) {
  const grid = document.getElementById("projects-grid");
  const empty = document.getElementById("projects-empty");
  const filters = document.getElementById("projects-filters");
  if (!data || data.length === 0) {
    grid.innerHTML = "";
    if (filters) filters.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");
  ALL_PROJECTS = data;
  if (filters && !filters.dataset.bound) {
    filters.dataset.bound = "1";
    filters.addEventListener("click", (e) => {
      const b = e.target.closest(".cat-chip");
      if (!b) return;
      PROJECT_FILTER = b.dataset.cat;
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
