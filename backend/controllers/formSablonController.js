const FormSablonu = require("../models/FormSablonu");

// ✅ 1. Yeni form şablonu oluşturur
const formSablonuOlustur = async (req, res) => {
  try {
    const { sablonAdi, sorular, olusturanKullanici } = req.body;

    // Gerekli alanlar eksikse uyarı ver
    if (!sablonAdi || !Array.isArray(sorular) || sorular.length === 0 || !olusturanKullanici) {
      return res.status(400).json({ message: "Eksik veya geçersiz veri gönderildi" });
    }

    // Yeni şablon nesnesi oluştur
    const yeniForm = new FormSablonu({
      sablonAdi,
      olusturanKullanici,
      sorular
    });

    await yeniForm.save(); // Veritabanına kaydet
    res.status(201).json(yeniForm);
  } catch (error) {
    res.status(500).json({ message: "Form şablonu oluşturulamadı", error: error.message });
  }
};

// ✅ 2. Kayıtlı tüm şablonları getirir
const getAllFormSablonlari = async (req, res) => {
  try {
    // Yalnızca şablon adı ve soruları getir
    const sablonlar = await FormSablonu.find().select("sablonAdi sorular");
    res.status(200).json(sablonlar);
  } catch (error) {
    res.status(500).json({ message: "Şablonlar yüklenemedi", error: error.message });
  }
};

module.exports = {
  formSablonuOlustur,
  getAllFormSablonlari
};
