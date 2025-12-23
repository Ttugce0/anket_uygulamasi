const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Model yolu sende farklıysa düzelt: ../models/User
const User = require('../models/User');

// ✅ .env içindeki SECRET zorunlu olsun
if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET tanımlı değil! .env içine ekle: JWT_SECRET=anket-secret");
}
const JWT_SECRET = process.env.JWT_SECRET;           // sadece .env kullan
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

// ✅ Token üretme fonksiyonu
function signToken(user) {
  return jwt.sign(
    { userId: user._id.toString(), isAdmin: user.isAdmin || false, groups: user.groups || [] },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

/**
 * @route POST /api/auth/register
 * @body { username, email?, password, groups? }
 */
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, groups } = req.body || {};

    if (!username || !password) {
      return res.status(400).json({ message: 'username ve password zorunludur' });
    }

    // aynı username var mı?
    const existed = await User.findOne({ username: username.trim() });
    if (existed) {
      return res.status(409).json({ message: 'Bu kullanıcı adı zaten kayıtlı' });
    }

    if (email) {
      const emailUsed = await User.findOne({ email: email.trim().toLowerCase() });
      if (emailUsed) {
        return res.status(409).json({ message: 'Bu e-posta zaten kayıtlı' });
      }
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      username: username.trim(),
      email: email ? email.trim().toLowerCase() : undefined,
      password: hashed,
      isAdmin: false,
      groups: Array.isArray(groups) ? groups.map(g => g.toLowerCase()) : [] // 🔥 yeni ekleme
    });

    const token = signToken(user);

    return res.status(201).json({
      message: 'Kayıt başarılı',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email || null,
        isAdmin: user.isAdmin || false,
        groups: user.groups || [] // 🔥 yeni ekleme
      },
    });
  } catch (err) {
    console.error('REGISTER ERROR:', err);
    return res.status(500).json({ message: 'Sunucu hatası' });
  }
});

/**
 * @route POST /api/auth/login
 * @body { usernameOrEmail, password }
 */
router.post('/login', async (req, res) => {
  try {
    const { usernameOrEmail, password } = req.body || {};
    if (!usernameOrEmail || !password) {
      return res.status(400).json({ message: 'usernameOrEmail ve password zorunludur' });
    }

    const query = usernameOrEmail.includes('@')
      ? { email: usernameOrEmail.trim().toLowerCase() }
      : { username: usernameOrEmail.trim() };

    const user = await User.findOne(query);
    if (!user) return res.status(401).json({ message: 'Kullanıcı bulunamadı' });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ message: 'Şifre hatalı' });

    const token = signToken(user);

    return res.json({
      message: 'Giriş başarılı',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email || null,
        isAdmin: user.isAdmin || false,
        groups: user.groups || [] // 🔥 yeni ekleme
      },
    });
  } catch (err) {
    console.error('LOGIN ERROR:', err);
    return res.status(500).json({ message: 'Sunucu hatası' });
  }
});

// ✅ Ortak auth middleware
function auth(req, res, next) {
  const hdr = req.headers.authorization || '';
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Token yok' });
  try {
    const payload = jwt.verify(token, JWT_SECRET); // ✔️ aynı secret
    req.user = payload;
    next();
  } catch (err) {
    console.error("JWT verify hata:", err.message);
    return res.status(401).json({ message: 'Geçersiz veya süresi dolmuş token' });
  }
}

/**
 * @route GET /api/auth/me
 */
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('_id username email isAdmin groups'); // 🔥 groups dahil
    if (!user) return res.status(404).json({ message: 'Kullanıcı bulunamadı' });
    return res.json({ user });
  } catch (err) {
    console.error('ME ERROR:', err);
    return res.status(500).json({ message: 'Sunucu hatası' });
  }
});



const passport = require("passport");

// Google login başlat
router.get("/google", passport.authenticate("google", { scope: ["profile", "email"] }));

// Google login callback
router.get("/google/callback",
  passport.authenticate("google", { failureRedirect: "/frontend/login.html" }),
  (req, res) => {
    const token = signToken(req.user);
    res.redirect(`/frontend/dashboard.html?token=${token}`);
  }
);




module.exports = router;
