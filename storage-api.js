/* =========================================================
   storage-api.js — مساحة تخزين قاعدة البيانات (للأدمن فقط)
   GET /api/storage  →  { db, quota, used, free, percent, dataSize, storageSize, indexSize, collections:[...] }
   المتغير الاختياري: MONGODB_QUOTA_MB (الافتراضي 512 = الباقة المجانية في Atlas)
========================================================= */
const express = require("express");
const { getClient, requireAdmin } = require("./certificates-api").helpers;
const router = express.Router();

router.get("/", requireAdmin, async (req, res) => {
  try {
    const db = (await getClient()).db(process.env.MONGODB_DB || "portfolio");
    const st = await db.command({ dbStats: 1, scale: 1 });
    const names = (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name);
    const cols = [];
    for (const name of names) {
      try {
        const s = await db.command({ collStats: name, scale: 1 });
        cols.push({ name, count: s.count || 0, dataSize: s.size || 0, storageSize: s.storageSize || 0, indexSize: s.totalIndexSize || 0 });
      } catch (_) { /* collection غير متاحة */ }
    }
    cols.sort((a, b) => b.storageSize + b.indexSize - (a.storageSize + a.indexSize));
    const quota = Math.max(1, parseFloat(process.env.MONGODB_QUOTA_MB) || 512) * 1048576;
    const used = (st.storageSize || 0) + (st.indexSize || 0);
    res.set("Cache-Control", "no-store");
    res.json({
      db: db.databaseName, quota, used, free: Math.max(0, quota - used),
      percent: Math.min(100, (used / quota) * 100),
      dataSize: st.dataSize || 0, storageSize: st.storageSize || 0, indexSize: st.indexSize || 0,
      objects: st.objects || 0, collections: cols,
    });
  } catch (e) {
    console.error("storage:", e.message);
    res.status(500).json({ error: "تعذر قراءة مساحة التخزين" });
  }
});
module.exports = router;
