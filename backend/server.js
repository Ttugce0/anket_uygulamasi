const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config();

const passport = require('passport');
const session = require('express-session');

// ⭐ EKLENDİ
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('./models/User');

const app = express();

/* ---------------------- DB Modelleri (senin gibi kalsın) ---------------------- */
const Anket = require('./models/Anket');
const AnketCevap = require('./models/AnketCevap');

/* ------------------------------ Middlewares ----------------------------------- */
app.use(express.json());

// CORS – gerekirse origin’i kısıtlayabilirsin
app.use(cors({
  origin: true, // örn: ['http://localhost:5500', 'http://127.0.0.1:5500']
  credentials: true
}));

// Google OAuth (session) – senin kurduğun haliyle
app.use(session({
  secret: process.env.SESSION_SECRET || 'gizliSessionAnahtari',
  resave: false,
  saveUninitialized: false
}));
app.use(passport.initialize());
app.use(passport.session());

// ⭐ EKLENDİ - Google OAuth Strategy
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL   // 🔥 ENV’den al
  },
  async (accessToken, refreshToken, profile, done) => {
    console.log("✅ Google Strategy çalıştı, kullanıcı profili:", profile.displayName); // DEBUG
    try {
      let user = await User.findOne({ email: profile.emails[0].value });
      if (!user) {
        user = await User.create({
          username: profile.displayName,
          email: profile.emails[0].value,
          password: "-",
          groups: ["google"],
          isAdmin: false
        });
      }
      return done(null, user);
    } catch (err) {
      return done(err, null);
    }
  }
));


passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser((id, done) => {
  User.findById(id).then(user => done(null, user));
});

/* ----------------------- Statik Frontend Servisi ------------------------------ */
// Örn: /frontend/anket_cevapla.html
app.use('/frontend', express.static(path.resolve(__dirname, '..', 'frontend')));

/* ---------------------------- MongoDB Bağlantısı ------------------------------ */
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
  .then(() => console.log('✅ MongoDB bağlantısı başarılı'))
  .catch((err) => {
    console.error('❌ MongoDB bağlantı hatası:', err.message);
    process.exit(1);
  });

/* --------------------------------- Routes ------------------------------------- */
// ⚠️ Bu sırayı koru; 404 yakalayıcı bunların ALTINDA olmalı
app.use('/api/auth', require('./routes/auth'));
app.use('/api/protected', require('./routes/protected'));
app.use('/api/anketler', require('./routes/anketler'));          // <- public list burada
app.use('/api/sablonlar', require('./routes/sablonlar'));
app.use('/api/form-sablonlari', require('./routes/formSablonlari'));
app.use('/api/surveys', require('./routes/surveyRoutes'));
app.use('/api/survey-responses', require('./routes/surveyResponseRoutes'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/anketcevap', require('./routes/anketCevaplar'));
app.use('/api/cevapla', require('./routes/cevap'));

/* ----------------------------- Yardımcı Endpointler --------------------------- */
app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

// Test endpoint (root sayfası)
app.get('/', (req, res) => {
  res.send('🎉 Anket API aktif!');
});

// (Opsiyonel) kısa yol: /cevapla?shortCode=XXXX → HTML sayfasına yönlendir
app.get('/cevapla', (req, res) => {
  const shortcode = req.query.shortCode;
  if (!shortcode) {
    return res.status(400).send('ShortCode eksik');
  }

  // ✅ anket_cevapla.html dosyasını gönderiyoruz
  res.sendFile(path.join(__dirname, '../frontend/anket_cevapla.html'));
});

/* --------------------- JSON 404 & Genel Hata Yakalama ------------------------- */
// Buradan sonrası EN SONDAdır; üstteki route’lar eşleşmezse JSON 404 döner
app.use((req, res) => {
  res.status(404).json({
    message: 'Not Found',
    path: req.originalUrl
  });
});

// Genel hata yakalayıcı – daima JSON döndür
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  // İstemciye stack göndermiyoruz; mesaj yeterli
  res.status(err.status || 500).json({
    message: err.message || 'Sunucu hatası'
  });
});

/* --------------------------------- Server ------------------------------------- */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Sunucu ${PORT} portunda çalışıyor`);
});
