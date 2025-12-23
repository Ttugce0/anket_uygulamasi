const express = require('express');
const router = express.Router();
const Anket = require('../models/Anket');
const AnketCevap = require('../models/AnketCevap');
const verifyToken = require('../middleware/authMiddleware');
const jwt = require('jsonwebtoken');

// 🔹 ShortCode ile anket getir
router.get('/kod/:shortCode', async (req, res) => {
  try {
    const { shortCode } = req.params;
    const anket = await Anket.findOne({ shortCode });

    if (!anket) return res.status(404).json({ message: 'Anket bulunamadı' });

    res.json(anket);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

// 🔹 ShortCode ile cevap gönder
router.post('/cevap/:shortCode', async (req, res) => {
  try {
    const { shortCode } = req.params;
    const { adSoyad, cevaplar } = req.body;
    const token = req.headers.authorization?.split(' ')[1];

    let kullaniciId = null;
    let ipAdres =
      req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;

    // Token varsa decode et
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        kullaniciId = decoded.id || decoded.userId;
      } catch (err) {
        return res.status(401).json({ message: 'Geçersiz token' });
      }
    }

    // Anketi bul
    const anket = await Anket.findOne({ shortCode });
    if (!anket) return res.status(404).json({ message: 'Anket bulunamadı' });

    // Anket aktif mi kontrolü
    const now = new Date();
    if (anket.baslangicTarihi && anket.baslangicTarihi > now)
      return res.status(403).json({ message: 'Anket henüz başlamadı' });
    if (anket.bitisTarihi && anket.bitisTarihi < now)
      return res.status(403).json({ message: 'Anket süresi doldu' });

    // Tek cevap hakkı kontrolü
    if (anket.sadeceTekYanitaIzinVer) {
      let mevcutCevap;
      if (kullaniciId) {
        mevcutCevap = await AnketCevap.findOne({ anketId: anket._id, kullaniciId });
      } else {
        mevcutCevap = await AnketCevap.findOne({ anketId: anket._id, ipAdres });
      }
      if (mevcutCevap)
        return res.status(403).json({ message: 'Bu ankete zaten cevap verdiniz' });
    }

    // Cevap kaydet
    const yeniCevap = new AnketCevap({
      anketId: anket._id,
      kullaniciId,
      ipAdres: kullaniciId ? null : ipAdres,
      cevaplar,
      adSoyad
    });
    await yeniCevap.save();

    res.status(201).json({ message: 'Cevap kaydedildi' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

// 🔹 Anket sonuçlarını getir (istatistik)
router.get('/sonuclar/:shortCode', async (req, res) => {
  try {
    const { shortCode } = req.params;
    const anket = await Anket.findOne({ shortCode });

    if (!anket) return res.status(404).json({ message: 'Anket bulunamadı' });

    const cevaplar = await AnketCevap.find({ anketId: anket._id });

    const istatistik = {};

    // Her soruyu tara
    for (const soru of anket.sorular) {
      istatistik[soru._id] = {
        soruMetni: soru.soruMetni,
        soruTipi: soru.soruTipi,
        secenekler: {}
      };

      // Seçenekleri sıfırla
      for (const sec of soru.secenekler) {
        istatistik[soru._id].secenekler[sec._id] = {
          secenekMetni: sec.secenekMetni,
          sayi: 0
        };
      }

      // Cevapları say
      for (const cevap of cevaplar) {
        const verilen = cevap.cevaplar.find(
          (c) => c.soruId.toString() === soru._id.toString()
        );
        if (verilen) {
          if (Array.isArray(verilen.secenekId)) {
            verilen.secenekId.forEach((secId) => {
              if (istatistik[soru._id].secenekler[secId]) {
                istatistik[soru._id].secenekler[secId].sayi += 1;
              }
            });
          } else {
            const secId = verilen.secenekId;
            if (istatistik[soru._id].secenekler[secId]) {
              istatistik[soru._id].secenekler[secId].sayi += 1;
            }
          }
        }
      }
    }

    res.json({
      baslik: anket.baslik,
      toplamCevap: cevaplar.length,
      istatistik
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Sunucu hatası' });
  }
});

module.exports = router;
