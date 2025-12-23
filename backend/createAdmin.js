require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User'); // User modelinin yolu doğru olmalı

async function createAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('MongoDB bağlantısı başarılı');

    const username = 'adminKullaniciAdi';  // Buraya admin kullanıcı adını yaz
    const password = 'adminSifre';         // Buraya admin şifresini yaz

    const existingUser = await User.findOne({ username });
    if (existingUser) {
      console.log('Admin kullanıcı zaten mevcut.');
      process.exit(0);
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const adminUser = new User({
      username,
      password: hashedPassword,
      isAdmin: true  // isAdmin alanı User modelinde olmalı
    });

    await adminUser.save();
    console.log('Admin kullanıcı başarıyla oluşturuldu.');
    process.exit(0);
  } catch (error) {
    console.error('Hata oluştu:', error);
    process.exit(1);
  }
}

createAdmin();
