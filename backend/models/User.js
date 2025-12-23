const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  isAdmin: { type: Boolean, default: false },   // yönetici kontrolü
  groups: [{
  type: String,
  lowercase: true,   // otomatik küçük harfe çevir
  trim: true         // baştaki ve sondaki boşlukları sil
}],
                  // ✅ Kullanıcının ait olduğu gruplar (örn: "ogrenci", "mudur")
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
