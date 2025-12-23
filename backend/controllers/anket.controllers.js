const Anket = require('../models/Anket');

// ✔️ Yeni anket oluşturma
exports.anketOlustur = async (req, res) => {
  try {
    const {
      baslik,
      aciklama,
      sorular,
      anonim,
      beyanZorunlu,
      baslangicTarihi,
      bitisTarihi,
      sadeceTekYanitaIzinVer,
      ozel
    } = req.body;

    const yeniAnket = new Anket({
      baslik,
      aciklama,
      sorular,
      anonim,
      beyanZorunlu,
      baslangicTarihi,
      bitisTarihi,
      sadeceTekYanitaIzinVer,
      ozel,
      olusturanKullanici: req.user.id
    });

    const kaydedilen = await yeniAnket.save();
    res.status(201).json(kaydedilen);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✔️ Şablondan anket oluşturma
exports.sablondanAnketOlustur = async (req, res) => {
  try {
    const {
      sablonId,
      baslik,
      aciklama,
      anonim,
      beyanZorunlu,
      baslangicTarihi,
      bitisTarihi,
      sadeceTekYanitaIzinVer,
      ozel
    } = req.body;

    const sablon = await require('../models/FormSablonu').findById(sablonId);
    if (!sablon) return res.status(404).json({ message: 'Şablon bulunamadı' });

    const yeniAnket = new Anket({
      baslik,
      aciklama,
      sorular: sablon.sorular,
      anonim,
      beyanZorunlu,
      baslangicTarihi,
      bitisTarihi,
      sadeceTekYanitaIzinVer,
      ozel,
      olusturanKullanici: req.user.id
    });

    const kaydedilen = await yeniAnket.save();
    res.status(201).json(kaydedilen);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✔️ Tüm anketleri listele
exports.tumAnketleriGetir = async (req, res) => {
  try {
    const anketler = await Anket.find();
    res.json(anketler);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✔️ Aktif (süresi dolmamış) anketleri getir
exports.aktifAnketleriGetir = async (req, res) => {
  try {
    const simdi = new Date();
    const anketler = await Anket.find({ bitisTarihi: { $gt: simdi } });
    res.json(anketler);
  } catch (err) {
    res.status(500).json({ message: 'Aktif anketler alınamadı', error: err.message });
  }
};
