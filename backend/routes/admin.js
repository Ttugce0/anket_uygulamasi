const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Anket = require('../models/Anket');
const AnketCevap = require('../models/AnketCevap');
const { verifyToken } = require('../middleware/authMiddleware');  // ✅ destructuring doğru
const adminMiddleware = require('../middleware/adminMiddleware');  // ✅ tek fonksiyon import

// 🔹 Tüm kullanıcıları listele (admin yetkisi gerekli)
router.get('/kullanicilar', verifyToken, adminMiddleware, async (req, res) => {
  try {
    const users = await User.find().select('-password'); // şifre alanı hariç
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 🔹 Tüm anketleri listele (admin yetkisi gerekli)
router.get('/anketler', verifyToken, adminMiddleware, async (req, res) => {
  try {
    const anketler = await Anket.find();
    res.json(anketler);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 🔹 Tüm anket cevaplarını listele (admin yetkisi gerekli)
router.get('/cevaplar', verifyToken, adminMiddleware, async (req, res) => {
  try {
    const cevaplar = await AnketCevap.find().populate('anketId kullaniciId');
    res.json(cevaplar);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
