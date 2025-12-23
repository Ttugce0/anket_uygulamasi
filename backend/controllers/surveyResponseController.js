const SurveyResponse = require('../models/SurveyResponse');

const cevaplaSurvey = async (req, res) => {
  try {
    const yeniCevap = new SurveyResponse(req.body);
    const kayit = await yeniCevap.save();
    res.status(201).json(kayit);
  } catch (err) {
    res.status(500).json({ message: 'Cevap kaydedilemedi', error: err });
  }
};

const getSurveyResponses = async (req, res) => {
  try {
    const responses = await SurveyResponse.find({ anket: req.params.anketId });
    res.json(responses);
  } catch (err) {
    res.status(500).json({ message: 'Cevaplar alınamadı', error: err });
  }
};

module.exports = { cevaplaSurvey, getSurveyResponses };
