const express = require('express');
const router = express.Router();
const Anket = require('../models/Anket');
const AnketCevap = require('../models/AnketCevap');
const User = require('../models/User'); // grup kontrolü için
const jwt = require('jsonwebtoken');
const { generateShortCode } = require('../utils/shortCode');
const { getIpAdres } = require('../utils/ipHelper');

/* ---------------------- DEBUG MIDDLEWARE ---------------------- */
router.use((req, _res, next) => {
  console.log(`[anketler] ${req.method} ${req.originalUrl}`);
  next();
});

/* ------------------------- Sağlık Kontrolü -------------------- */
router.get('/__health', (req, res) => {
  res.json({ ok: true, router: 'anketler', time: new Date().toISOString() });
});

/* ------------------------- Yardımcı --------------------------- */
function tryDecodeToken(req) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return decoded.id || decoded.userId;
  } catch {
    return null;
  }
}

/* ========================== ENDPOINTLER ====================== */

// ✅ Tüm aktif anketleri döndür (frontend için)
router.get('/aktif', async (req, res) => {
  try {
    const now = new Date();
    const aktifAnketler = await Anket.find({
  ozel: false,
  sadeceUyelereOzel: false,
  shortCode: { $ne: null },
  baslangicTarihi: { $lte: now },
  bitisTarihi: { $gte: now }
})
  .sort({ createdAt: -1 })
  .select('baslik aciklama shortCode createdAt');


    if (!aktifAnketler || aktifAnketler.length === 0) {
      return res.status(404).json({ message: 'Aktif bir anket bulunamadı' });
    }

    res.json(aktifAnketler); // 🔥 artık array dönüyor
  } catch (err) {
    console.error('aktif anket hata:', err);
    res.status(500).json({ message: 'Sunucu hatası: Aktif anket alınamadı' });
  }
});


// ✅ Kısa kod ile anket getir
router.get('/kod/:shortCode', async (req, res) => {
  try {
    const anket = await Anket.findOne({ shortCode: req.params.shortCode })
      .select('baslik aciklama sorular anonim beyanZorunlu ozel sadeceUyelereOzel izinliGruplar baslangicTarihi bitisTarihi olusturanKullanici');

    if (!anket) return res.status(404).json({ message: 'Anket bulunamadı' });

    const now = new Date();
    if (anket.baslangicTarihi && anket.baslangicTarihi > now)
      return res.status(403).json({ message: 'Anket henüz başlamadı' });
    if (anket.bitisTarihi && anket.bitisTarihi < now)
      return res.status(410).json({ message: 'Anket süresi doldu' });

    if (anket.ozel && anket.sadeceUyelereOzel) {
      const kullaniciId = tryDecodeToken(req);
      if (!kullaniciId) return res.status(401).json({ message: 'Giriş yapmanız gerekiyor' });

      const user = await User.findById(kullaniciId);
      if (!user) return res.status(401).json({ message: 'Kullanıcı bulunamadı' });

      let izinli = anket.izinliGruplar?.some(grup => user.groups.includes(grup));

      // 🔥 Anketi oluşturan kullanıcıya da her zaman izin ver
      if (String(anket.olusturanKullanici) === String(user._id)) {
        izinli = true;
      }

      if (!izinli) {
        return res.status(403).json({ message: 'Bu ankete erişim izniniz yok' });
      }
    }

    res.json(anket);
  } catch (err) {
    console.error('/kod hata:', err);
    res.status(500).json({ message: err.message });
  }
});

// ✅ Anket oluşturma
router.post('/olustur', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'Token gerekli' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id || decoded.userId;

    let { baslik, aciklama, sorular, gizlilik, bitisTarihi, ozel,
      sadeceUyelereOzel, izinliGruplar } = req.body;

    if (!baslik) return res.status(400).json({ message: 'Başlık zorunludur' });
    if (!sorular || sorular.length === 0) return res.status(400).json({ message: 'En az 1 soru eklenmelidir' });

    const anonim = gizlilik === 'gizli';
    const beyanZorunlu = gizlilik === 'acik';
    const baslangicTarihi = new Date();
    const sadeceTekYanitaIzinVer = true;

    let shortCode;
    let isUnique = false;
    while (!isUnique) {
      shortCode = generateShortCode();
      const exist = await Anket.findOne({ shortCode });
      if (!exist) isUnique = true;
    }

    // 🔥 Kullanıcının gruplarını otomatik ekle
    let izinliGruplarFinal = Array.isArray(izinliGruplar) ? izinliGruplar : [];
    const user = await User.findById(userId);
    if (user && Array.isArray(user.groups)) {
      user.groups.forEach(g => {
        if (!izinliGruplarFinal.includes(g)) izinliGruplarFinal.push(g);
      });
    }

    const yeniAnket = new Anket({
      baslik, aciklama, sorular, anonim, beyanZorunlu,
      baslangicTarihi, bitisTarihi, sadeceTekYanitaIzinVer,
      ozel, sadeceUyelereOzel,
      izinliGruplar: izinliGruplarFinal,
      shortCode, olusturanKullanici: userId
    });

    const kayit = await yeniAnket.save();
    res.status(201).json({
      message: 'Anket başarıyla kaydedildi',
      anketId: kayit._id,
      shortCode: kayit.shortCode
    });
  } catch (err) {
    console.error('❌ /olustur hata detay:', err);
    res.status(500).json({ message: 'Sunucu hatası: ' + err.message });
  }
});

// ✅ Anket cevaplama (frontend ile uyumlu)
router.post('/:shortCode', async (req, res) => {
  try {
    const { shortCode } = req.params;
    const { adSoyad, cevaplar } = req.body;

    const anket = await Anket.findOne({ shortCode });
    if (!anket) return res.status(404).json({ message: 'Anket bulunamadı' });

    const now = new Date();
    if (anket.bitisTarihi && anket.bitisTarihi < now) {
      return res.status(410).json({ message: 'Anket süresi dolduğu için cevaplanamaz' });
    }

    if (anket.ozel && anket.sadeceUyelereOzel) {
      const kullaniciId = tryDecodeToken(req);
      if (!kullaniciId) return res.status(401).json({ message: 'Giriş yapmanız gerekiyor' });

      const user = await User.findById(kullaniciId);
      if (!user) return res.status(401).json({ message: 'Kullanıcı bulunamadı' });

      let izinli = anket.izinliGruplar?.some(grup => user.groups.includes(grup));

      // 🔥 Anketi oluşturan kullanıcıya da her zaman izin ver
      if (String(anket.olusturanKullanici) === String(user._id)) {
        izinli = true;
      }

      if (!izinli) {
        return res.status(403).json({ message: 'Bu ankete erişim izniniz yok' });
      }
    }

    if (!cevaplar || !Array.isArray(cevaplar) || cevaplar.length === 0) {
      return res.status(400).json({ message: 'Cevaplar eksik veya boş' });
    }

    if (!anket.anonim && !adSoyad) {
      return res.status(400).json({ message: 'Ad soyad zorunlu' });
    }

    const ipAdres = getIpAdres(req);
    const query = { anketId: anket._id };
    if (anket.anonim) query.ipAdres = ipAdres;
    else query.adSoyad = adSoyad;

    const dahaOnceCevaplanmis = await AnketCevap.findOne(query);
    if (dahaOnceCevaplanmis) {
      return res.status(400).json({ message: 'Bu ankete zaten cevap verdiniz.' });
    }

    const yeniCevap = new AnketCevap({
      anketId: anket._id,
      kullaniciId: (anket.ozel && anket.sadeceUyelereOzel) ? tryDecodeToken(req) : null,
      adSoyad: anket.anonim ? null : adSoyad,
      ipAdres: anket.anonim ? ipAdres : null,
      cevaplar
    });

    await yeniCevap.save();
    res.status(201).json({ message: 'Cevap başarıyla kaydedildi' });
  } catch (err) {
    console.error('cevap hata:', err);
    res.status(500).json({ message: 'Sunucu hatası oluştu' });
  }
});

// ✅ Herkese açık anket listesi
router.get('/public', async (req, res) => {
  try {
    const { q = '', page = 1, limit = 12, sort = 'newest' } = req.query;
    const now = new Date();
    const baseFilter = {
      ozel: false,
      $or: [{ sadeceUyelereOzel: { $exists: false } }, { sadeceUyelereOzel: false }],
      shortCode: { $ne: null },
      $and: [
        { $or: [{ baslangicTarihi: { $lte: now } }, { baslangicTarihi: { $exists: false } }] },
        { $or: [{ bitisTarihi: { $gt: now } }, { bitisTarihi: { $exists: false } }] }
      ]
    };
    const searchFilter = q
      ? { $or: [{ baslik: { $regex: q, $options: 'i' } }, { aciklama: { $regex: q, $options: 'i' } }] }
      : {};
    const filter = { ...baseFilter, ...searchFilter };

    let sortStage = { createdAt: -1 };
    if (sort === 'ending') sortStage = { bitisTarihi: 1, createdAt: -1 };
    if (sort === 'popular') sortStage = { createdAt: -1 };

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 12, 1), 50);

    const [items, total] = await Promise.all([
      Anket.find(filter, {
        baslik: 1, aciklama: 1, shortCode: 1,
        bitisTarihi: 1, baslangicTarihi: 1,
        createdAt: 1, cevapSayisi: 1,
        kapakGorselUrl: 1, kategori: 1
      })
        .sort(sortStage)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Anket.countDocuments(filter)
    ]);

    return res.json({
      items,
      total,
      page: pageNum,
      pageSize: limitNum,
      totalPages: Math.ceil(total / limitNum)
    });
  } catch (err) {
    console.error('Public survey list error:', err);
    return res.status(500).json({ message: 'Sunucu hatası' });
  }
});

module.exports = router;
