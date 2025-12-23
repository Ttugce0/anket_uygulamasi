const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Anket = require('../models/Anket');
const AnketCevap = require('../models/AnketCevap');

/* 🔑 Opsiyonel Token Middleware */
function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];

  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      req.user = {
        _id: decoded.userId,
        isAdmin: decoded.isAdmin || false
      };
    } catch (err) {
      console.warn("⚠️ Geçersiz token:", err.message);
      req.user = null; 
    }
  } else {
    req.user = null;
  }

  next();
}

// ✅ Cevap gönderme
router.post('/:shortCode', optionalAuth, async (req, res) => {
  try {
    const { shortCode } = req.params;
    const { adSoyad, cevaplar } = req.body;
    const kullaniciId = req.user?._id || null;

    const anket = await Anket.findOne({ shortCode });
    if (!anket) return res.status(404).json({ message: 'Anket bulunamadı' });

    // 🔒 Sadece üyelere özel ise ve kullanıcı login değilse
    if (anket.ozel && anket.sadeceUyelereOzel && !kullaniciId) {
      return res.status(401).json({ message: 'Token bulunamadı, giriş yapmalısınız.' });
    }

    // ⛔ Aynı kullanıcı tekrar cevaplamasın
    if (anket.sadeceTekYanitaIzinVer && kullaniciId) {
      const zatenCevapVermis = await AnketCevap.findOne({
        anketId: anket._id,
        kullaniciId: kullaniciId
      });
      if (zatenCevapVermis) {
        return res.status(403).json({ message: 'Bu anketi zaten cevapladınız.' });
      }
    }

    // 💾 Cevabı kaydet
    const yeniCevap = new AnketCevap({
      anketId: anket._id,
      kullaniciId,
      adSoyad: adSoyad || '',
      cevaplar: (cevaplar || []).map(c => ({
        soruId: c.soruId,
        secilenSecenekler: c.secilenSecenekler
      }))
    });

    await yeniCevap.save();
    res.status(201).json({ message: 'Cevap başarıyla kaydedildi' });

  } catch (err) {
    console.error('Cevap kaydederken hata:', err);
    res.status(500).json({ message: 'Sunucu hatası' });
  }
});

module.exports = router;
