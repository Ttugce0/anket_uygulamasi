const express = require('express');
const router = express.Router();
const { cevaplaSurvey } = require('../controllers/surveyResponseController');

// POST /api/surveys/cevapla
router.post('/cevapla', cevaplaSurvey);

module.exports = router;
