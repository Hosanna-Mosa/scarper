const express = require('express');
const router = express.Router();
const apiKeyController = require('../controllers/apiKeyController');
const { protect, admin } = require('../middleware/authMiddleware');

router.post('/', protect, admin, apiKeyController.addKey);
router.get('/', protect, admin, apiKeyController.getKeys);

module.exports = router;
