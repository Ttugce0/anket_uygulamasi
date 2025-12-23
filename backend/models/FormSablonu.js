const mongoose = require('mongoose');

// ✅ Alt seçenek (choice/option) şeması
const SecenekSchema = new mongoose.Schema({
  secenekMetni: { type: String, required: true }
});

// ✅ Ana form şablonu şeması
const FormSablonuSchema = new mongoose.Schema({
  sablonAdi: {
    type: String,
    required: true,
    trim: true
  },
  olusturanKullanici: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  kategori: {
    type: String,
    required: false,
    default: 'Genel'
  },
  aciklama: {
    type: String,
    default: ''
  },
  kullanilmaSayisi: {
    type: Number,
    default: 0
  },
  ornekSorular: [
    {
      soruMetni: { type: String },
      soruTipi: { type: String, enum: ['tekSecim', 'cokluSecim'] }
    }
  ],
  sorular: [
    {
      soruMetni: {
        type: String,
        required: true,
        trim: true
      },
      soruTipi: {
        type: String,
        enum: ['tekSecim', 'cokluSecim'],
        default: 'tekSecim'
      },
      secenekler: [SecenekSchema]
    }
  ]
}, { timestamps: true });

module.exports = mongoose.model('FormSablonu', FormSablonuSchema, 'formsablonlari');
// -----------------------------------------------------^^^^^^^^^^^^^^^^^^^^

