// backend/models/SurveyResponse.js
const mongoose = require('mongoose');

// Anket cevaplarını tutan şema
const responseSchema = new mongoose.Schema({
  surveyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Survey',
    required: true // Cevap hangi ankete ait?
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null  // Eğer anket anonim ise kullanıcı bilgisi null olur
  },
  answers: [
    {
      questionId: String, // Hangi soruya...
      answer: mongoose.Schema.Types.Mixed // ... verilen cevap
    }
  ],
  createdAt: {
    type: Date,
    default: Date.now // Cevap zamanı
  }
});

module.exports = mongoose.model('SurveyResponse', responseSchema);
