const mongoose = require('mongoose');

const AnketCevapSchema = new mongoose.Schema({
  anketId:     { type: mongoose.Schema.Types.ObjectId, ref: 'Anket', required: true },

  // ✅ Giriş yapmış kullanıcıya ait cevaplar (gruplu/özel anketlerde dolu olur)
  kullaniciId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  // ✅ Alternatif olarak aynı kullanıcıyı userId alanında da tutabilirsin
  userId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  // ✅ Açık beyanlı (anonim değilse) anketler için isim bilgisi
  adSoyad:     { type: String },

  // ✅ Anonim anketlerde IP adresiyle sınırlamak istersen
  ipAdres:     { type: String },

  // ✅ Kullanıcının verdiği cevaplar
  cevaplar: [{
    soruId:            { type: mongoose.Schema.Types.ObjectId, required: true },
    secilenSecenekler: [{ type: String }]
  }],

  cevapTarihi: { type: Date, default: Date.now }
}, { timestamps: true });

/** 
 * 🔐 Kullanıcı başına aynı ankete ikinci cevabı DB seviyesinde engelle 
 * - Eğer kullaniciId varsa (özel/gruplu anketlerde) unique constraint devreye girer
 * - userId alanı da eklenmiş olup, aynı mantık için kullanılabilir
 * - Anonim anketlerde bu constraint çalışmaz, IP/adSoyad kontrolü yine backend tarafında yapılır
 */
AnketCevapSchema.index(
  { anketId: 1, kullaniciId: 1 },
  { unique: true, partialFilterExpression: { kullaniciId: { $exists: true, $ne: null } } }
);

AnketCevapSchema.index(
  { anketId: 1, userId: 1 },
  { unique: true, partialFilterExpression: { userId: { $exists: true, $ne: null } } }
);

/** 🔎 Raporlama & performans için anket bazlı sıralı index */
AnketCevapSchema.index({ anketId: 1, createdAt: -1 });

module.exports = mongoose.model('AnketCevap', AnketCevapSchema);
