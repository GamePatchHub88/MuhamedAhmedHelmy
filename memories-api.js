/* =========================================================
   memories-api.js — واجهة "صور تذكارية" (Express + MongoDB)
   Collection: memories. كل مستند = صورة واحدة (كاملة بجودتها + مصغّرة خفيفة للمعرض).
   - GET    /api/memories                عام: القائمة (بدون بيانات الصور)
   - GET    /api/memories/:id/thumb      عام: المصغّرة
   - GET    /api/memories/:id/full       عام: الصورة الكاملة (للتكبير)
   - POST   /api/memories                أدمن: { image, thumb, w, h, caption, order_index }
   - PUT    /api/memories/:id            أدمن: { caption, order_index }
   - DELETE /api/memories/:id            أدمن: حذف
========================================================= */
const express = require("express");
const { ObjectId, Binary } = require("mongodb");
const { getClient, requireAdmin, parseImage, binToBuf } = require("./certificates-api").helpers;

async function getCol() {
  const col = (await getClient()).db(process.env.MONGODB_DB || "portfolio").collection("memories");
  if (!global.__memoriesIndexed) { global.__memoriesIndexed = true; col.createIndex({ order_index: 1, created_at: -1 }).catch(() => {}); }
  return col;
}
const clean = (v, n) => String(v == null ? "" : v).trim().slice(0, n);
const toId = (s) => (ObjectId.isValid(s) ? new ObjectId(s) : null);
const ver = (d) => (d.updated_at ? new Date(d.updated_at).getTime() : 0);
const pub = (d) => ({
  id: String(d._id),
  caption: d.caption || "",
  order_index: d.order_index || 0,
  w: d.w || 0,
  h: d.h || 0,
  thumb: `/api/memories/${d._id}/thumb?v=${ver(d)}`,
  full: `/api/memories/${d._id}/full?v=${ver(d)}`,
  size: (d.size || 0) + (d.thumb_size || 0),
});

const router = express.Router();
const _json = express.json({ limit: "4mb" });
const json = (req, res, next) => _json(req, res, (err) => {
  if (!err) return next();
  res.status(err.status || 400).json({ error: err.type === "entity.too.large" ? "الصورة كبيرة جدًا — جرّب صورة أصغر" : "طلب غير صالح" });
});
const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) => {
    console.error("memories:", e.message);
    res.status(e.status || 500).json({ error: e.status ? e.message : "server error" + (req.method !== "GET" ? ": " + String(e.message || e).slice(0, 200) : "") });
  });

router.get("/", wrap(async (req, res) => {
  const docs = await (await getCol()).find({}, { projection: { image: 0, thumb: 0 } }).sort({ order_index: 1, created_at: -1 }).toArray();
  res.set("Cache-Control", req.query.all === "1" ? "no-store" : "public, max-age=0, s-maxage=15, stale-while-revalidate=60");
  res.json(docs.map(pub));
}));

function sendImage(field, mimeField) {
  return wrap(async (req, res) => {
    const _id = toId(req.params.id);
    if (!_id) return res.sendStatus(404);
    const d = await (await getCol()).findOne({ _id }, { projection: { [field]: 1, [mimeField]: 1 } });
    const buf = d ? binToBuf(d[field]) : null;
    if (!buf || !buf.length) { res.set("Cache-Control", "no-store"); return res.sendStatus(404); }
    res.set({ "Content-Type": d[mimeField] || "image/webp", "Content-Length": String(buf.length), "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" });
    res.end(buf);
  });
}
router.get("/:id/thumb", sendImage("thumb", "thumb_mime"));
router.get("/:id/full", sendImage("image", "mime"));

router.post("/", requireAdmin, json, wrap(async (req, res) => {
  const b = req.body || {};
  let img, th;
  try {
    // الكاملة: نفس الدقة المرفوعة (الضغط تم في المتصفح)، السيرفر يضغط فقط لو تجاوزت الحد
    img = await parseImage(b.image, { maxBytes: 900 * 1024, maxDim: 2400, quality: 85 });
    th = b.thumb ? await parseImage(b.thumb, { maxBytes: 150 * 1024, maxDim: 640, quality: 70 }) : null;
  } catch (e) { return res.status(400).json({ error: e.message }); }
  const now = new Date();
  const r = await (await getCol()).insertOne({
    caption: clean(b.caption, 200),
    order_index: parseInt(b.order_index, 10) || 0,
    w: Math.min(20000, parseInt(b.w, 10) || 0), h: Math.min(20000, parseInt(b.h, 10) || 0),
    image: new Binary(img.buf), mime: img.mime, size: img.buf.length,
    thumb: new Binary((th || img).buf), thumb_mime: (th || img).mime, thumb_size: th ? th.buf.length : 0,
    created_at: now, updated_at: now,
  });
  res.status(201).json({ id: String(r.insertedId), size: img.buf.length });
}));

router.put("/:id", requireAdmin, json, wrap(async (req, res) => {
  const _id = toId(req.params.id);
  if (!_id) return res.status(404).json({ error: "not found" });
  const b = req.body || {};
  const set = { updated_at: new Date() };
  if (b.caption !== undefined) set.caption = clean(b.caption, 200);
  if (b.order_index !== undefined) set.order_index = parseInt(b.order_index, 10) || 0;
  const r = await (await getCol()).updateOne({ _id }, { $set: set });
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
