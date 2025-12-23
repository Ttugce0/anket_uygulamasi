const express = require('express');
const router = express.Router();
const { getSurveyResponses } = require('../controllers/surveyResponseController');

// GET /api/survey-responses/:anketId
router.get('/:anketId', getSurveyResponses);

module.exports = router;
