console.log("✅ formSablonlari.js yüklendi");
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const FormSablon = require('../models/FormSablonu');

/* ============================================================================
   ✅ AUTH MIDDLEWARE – güçlendirildi (id/userId/_id varyasyonları desteklenir)
   ============================================================================ */
function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    console.warn("⚠️  Token header yok");
    return res.status(401).json({ message: 'Token bulunamadı' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Bazı sistemlerde id alanı farklı isimde olabilir
    req.userId = decoded.id || decoded.userId || decoded._id;
    req.userIsAdmin = decoded.isAdmin || false;

    if (!req.userId) {
      console.warn("⚠️  JWT içinde id alanı bulunamadı. decoded:", decoded);
      return res.status(403).json({ message: 'Token geçersiz (id yok)' });
    }
    next();
  } catch (err) {
    console.error("❌ JWT verify hata:", err.message);
    return res.status(403).json({ message: 'Token geçersiz' });
  }
}

/* ============================================================================
   ✅ 1) ŞABLON OLUŞTUR
   POST /api/form-sablonlari/olustur
   ============================================================================ */
router.post('/olustur', authMiddleware, async (req, res) => {
  try {
    const { sablonAdi, sorular } = req.body;

    console.log("📩 /form-sablonlari/olustur body:", req.body);
    console.log("👤 req.userId:", req.userId);

    const yeni = new FormSablon({
      sablonAdi,
      sorular,
      olusturanKullanici: req.userId || req.body.olusturanKullanici
    });

    const kayit = await yeni.save();
    console.log("✅ Şablon kaydedildi:", kayit._id);
    res.status(201).json(kayit);
  } catch (err) {
    console.error("❌ Şablon kayıt hatası:", err);
    res.status(500).json({ message: err.message || 'Şablon kaydedilemedi' });
  }
});

/* ============================================================================
   ✅ 2) TÜM ŞABLONLARI GETİR (Filtre yok!)
   GET /api/form-sablonlari
   ============================================================================ */
router.get('/', authMiddleware, async (req, res) => {
  try {
    const sablonlar = await FormSablon
      .find()
      .select('sablonAdi sorular createdAt');
    res.json(sablonlar);
  } catch (err) {
    console.error("❌ Listeleme hatası:", err);
    res.status(500).json({ message: err.message });
  }
});

/* ============================================================================
   ✅ 3) BELİRLİ BİR ŞABLONU GETİR
   GET /api/form-sablonlari/:id
   ============================================================================ */
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const sablon = await FormSablon.findOne({
      _id: req.params.id
    });

    if (!sablon) return res.status(404).json({ message: 'Şablon bulunamadı' });
    res.json(sablon);
  } catch (err) {
    console.error("❌ Tek şablon hatası:", err);
    res.status(500).json({ message: err.message });
  }
});

/* ============================================================================
   ✅ 4) TÜM ŞABLONLARI GETİR (Public)
   GET /api/form-sablonlari/public/all
   ============================================================================ */
router.get('/public/all', async (req, res) => {
  try {
    const sablonlar = await FormSablon.find()
      .select('sablonAdi aciklama kategori kullanilmaSayisi createdAt');
    res.json(sablonlar);
  } catch (err) {
    console.error("❌ Public liste hatası:", err);
    res.status(500).json({ message: err.message });
  }
});

/* ============================================================================
   🧪 Debug: tüm şablonlar
   GET /api/form-sablonlari/debug/all
   ============================================================================ */
router.get('/debug/all', async (req, res) => {
  const sablonlar = await FormSablon.find();
  res.json(sablonlar);
});

module.exports = router;
