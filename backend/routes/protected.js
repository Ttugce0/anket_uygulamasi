const express = require('express');
const router = express.Router();
const { getProtectedData } = require('../controllers/protectedController');

router.get('/veri', getProtectedData);

module.exports = router;
