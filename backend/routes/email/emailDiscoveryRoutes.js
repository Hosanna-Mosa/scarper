const express = require('express');
const emailDiscoveryController = require('../../controllers/email/emailDiscoveryController');
const { protect } = require('../../middleware/authMiddleware');

const router = express.Router();

// Email Discovery Engine API Endpoints
router.post('/run/:leadId', protect, emailDiscoveryController.runSingle);
router.post('/run-batch', protect, emailDiscoveryController.runBatch);
router.get('/status', protect, emailDiscoveryController.getStatus);
router.get('/history', protect, emailDiscoveryController.getHistory);

module.exports = router;
