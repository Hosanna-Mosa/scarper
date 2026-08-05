const express = require('express');
const apiKeyController = require('../../controllers/scraper/apiKeyController');
const { protect, admin } = require('../../middleware/authMiddleware');

const router = express.Router();

router.post('/', protect, admin, apiKeyController.addKey);
router.get('/', protect, admin, apiKeyController.getKeys);
router.get('/status', protect, apiKeyController.getApiStatus);
router.get('/check-health', protect, apiKeyController.checkHealth);
router.post('/test-trigger-error', protect, admin, apiKeyController.testTriggerError);
router.post('/clear-error', protect, admin, apiKeyController.clearApiError);

module.exports = router;
