const mongoose = require('mongoose');

const AnketSchema = new mongoose.Schema({
  baslik: { type: String, required: true },
  aciklama: { type: String },
  sorular: [
    {
      soruMetni: { type: String, required: true },
      secenekler: [
        {
          secenekMetni: { type: String, required: true }
        }
      ]
    }
  ],
  anonim: { type: Boolean, default: false },
  beyanZorunlu: { type: Boolean, default: false },
  baslangicTarihi: { type: Date, default: Date.now },
  bitisTarihi: { type: Date },
  sadeceTekYanitaIzinVer: { type: Boolean, default: true },

  // ✅ Gruba özel alanlar
  ozel: { type: Boolean, default: false },               // anket gruba özel mi?
  sadeceUyelereOzel: { type: Boolean, default: false },  // sadece giriş yapan üyeler mi görecek?
  izinliGruplar: [{ type: String, lowercase: true, trim: true, index: true }], // ✅ gruplara özel izin

  shortCode: { type: String, unique: true, sparse: true },
  olusturanKullanici: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('Anket', AnketSchema);
