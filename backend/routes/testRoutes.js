const express = require('express');
const router = express.Router();
const { getWelcomeMessage } = require('../controllers/testController');

// Test Route
router.get('/', getWelcomeMessage);

module.exports = router;
