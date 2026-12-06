/* =========================================================
   journey-api.js — واجهة "رحلتي في التطور" (Express + MongoDB)
   Collection: journey (نفس قاعدة الشهادات). كل محطة: عنوان + (صورة أو اتنين).
   - GET    /api/journey                    عام: المحطات (بدون الصور الثقيلة)
   - GET    /api/journey/:id/image/:n       عام: صورة رقم n (0 أو 1)
   - POST   /api/journey                    أدمن: إضافة   { title, date, text, order_index, images:[dataUrl,...≤2] }
   - PUT    /api/journey/:id                أدمن: تعديل (images اختيارية: لو اتبعتت تستبدل الحالية)
   - DELETE /api/journey/:id                أدمن: حذف
========================================================= */
const express = require("express");
const { ObjectId, Binary } = require("mongodb");
const { getClient, requireAdmin, parseImage, binToBuf } = require("./certificates-api").helpers;

async function getCol() {
  const col = (await getClient()).db(process.env.MONGODB_DB || "portfolio").collection("journey");
  if (!global.__journeyIndexed) { global.__journeyIndexed = true; col.createIndex({ order_index: 1, created_at: -1 }).catch(() => {}); }
  return col;
}
const clean = (v, n) => String(v == null ? "" : v).trim().slice(0, n);
const toId = (s) => (ObjectId.isValid(s) ? new ObjectId(s) : null);
const ver = (d) => (d.updated_at ? new Date(d.updated_at).getTime() : 0);
const pub = (d) => ({
  id: String(d._id),
  title: d.title || "",
  date: d.date || "",
  text: d.text || "",
  order_index: d.order_index || 0,
  images: (d.images || []).map((im, i) => `/api/journey/${d._id}/image/${i}?v=${ver(d)}`),
  size: (d.images || []).reduce((a, im) => a + (im.size || 0), 0),
});
// كل عنصر: dataURL جديد، أو { keep: n } للإبقاء على صورة موجودة (existing = صور المحطة الحالية)
async function parseImages(list, existing) {
  const arr = (Array.isArray(list) ? list : []).slice(0, 2);
  const out = [];
  for (const u of arr) {
    if (u && typeof u === "object") {
      const old = existing && existing[parseInt(u.keep, 10)];
      if (old) out.push(old);
      continue;
    }
    const { buf, mime } = await parseImage(u, { maxBytes: 900 * 1024, maxDim: 1800, quality: 82 });
    out.push({ data: new Binary(buf), mime, size: buf.length });
  }
  return out;
}

const router = express.Router();
const _json = express.json({ limit: "4mb" });
const json = (req, res, next) => _json(req, res, (err) => {
  if (!err) return next();
  res.status(err.status || 400).json({ error: err.type === "entity.too.large" ? "الصور كبيرة جدًا — جرّب صور أصغر" : "طلب غير صالح" });
});
const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) => {
    console.error("journey:", e.message);
    res.status(e.status || 500).json({ error: e.status ? e.message : "server error" + (req.method !== "GET" ? ": " + String(e.message || e).slice(0, 200) : "") });
  });

router.get("/", wrap(async (req, res) => {
  const col = await getCol();
  const docs = await col.find({}, { projection: { "images.data": 0 } }).sort({ order_index: 1, created_at: -1 }).toArray();
  // الأدمن (?all=1): بدون كاش — العام: كاش قصير
  res.set("Cache-Control", req.query.all === "1" ? "no-store" : "public, max-age=0, s-maxage=15, stale-while-revalidate=60");
  res.json(docs.map(pub));
}));

router.get("/:id/image/:n", wrap(async (req, res) => {
  const _id = toId(req.params.id), n = parseInt(req.params.n, 10);
  if (!_id || !(n >= 0 && n < 2)) return res.sendStatus(404);
  const d = await (await getCol()).findOne({ _id }, { projection: { images: 1 } });
  const im = d && d.images && d.images[n];
  const buf = im ? binToBuf(im.data) : null;
  if (!buf || !buf.length) { res.set("Cache-Control", "no-store"); return res.sendStatus(404); }
  res.set({ "Content-Type": im.mime || "image/webp", "Content-Length": String(buf.length), "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" });
  res.end(buf);
}));

router.post("/", requireAdmin, json, wrap(async (req, res) => {
  const b = req.body || {};
  const title = clean(b.title, 120);
  if (!title) return res.status(400).json({ error: "اكتب عنوان المحطة" });
  let images;
  try { images = await parseImages(b.images); } catch (e) { return res.status(400).json({ error: e.message }); }
  const now = new Date();
  const r = await (await getCol()).insertOne({
    title, date: clean(b.date, 40), text: clean(b.text, 400),
    order_index: parseInt(b.order_index, 10) || 0, images, created_at: now, updated_at: now,
  });
  res.status(201).json({ id: String(r.insertedId) });
}));

router.put("/:id", requireAdmin, json, wrap(async (req, res) => {
  const _id = toId(req.params.id);
  if (!_id) return res.status(404).json({ error: "not found" });
  const b = req.body || {};
  const set = { updated_at: new Date() };
  if (b.title !== undefined) { set.title = clean(b.title, 120); if (!set.title) return res.status(400).json({ error: "اكتب عنوان المحطة" }); }
  if (b.date !== undefined) set.date = clean(b.date, 40);
  if (b.text !== undefined) set.text = clean(b.text, 400);
  if (b.order_index !== undefined) set.order_index = parseInt(b.order_index, 10) || 0;
  const col = await getCol();
  if (Array.isArray(b.images)) {
    try {
      const cur = b.images.some((x) => x && typeof x === "object") ? await col.findOne({ _id }, { projection: { images: 1 } }) : null;
      set.images = await parseImages(b.images, cur && cur.images);
    } catch (e) { return res.status(400).json({ error: e.message }); }
  }
  const r = await col.updateOne({ _id }, { $set: set });
  if (!r.matchedCount) return res.status(404).json({ error: "not found" });
  res.json({ ok: true });
}));

router.delete("/:id", requireAdmin, wrap(async (req, res) => {
  const _id = toId(req.params.id);
  if (!_id) return res.status(404).json({ error: "not found" });
  await (await getCol()).deleteOne({ _id });
  res.json({ ok: true });
}));

module.exports = router;
